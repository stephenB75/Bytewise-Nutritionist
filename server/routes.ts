import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { isAuthenticated, optionalAuth, createAuthClient, supabaseAdmin, createAuthenticatedHandler, type AuthenticatedRequest } from "./supabaseAuth";
// Lazy load heavy services to prevent startup hangs
// import { usdaService } from "./services/usdaService";
// import { analyzeFoodImage, getNutritionFromUSDA } from "./aiService";
import { db } from "./db";
import { meals, userPhotos } from "@shared/schema";
import { eq, and, gte, desc, inArray } from "drizzle-orm";
import { z } from "zod";
import { supabaseStorageService } from "./supabaseStorage";
import express from "express";
import { isSupabaseRateLimit } from "./authErrors";
import { registerFriendsRoutes } from "./friendsRoutes";
import { perClientLimit, registerPackagedFoodRoutes } from "./packagedFoodRoutes";
import { registerNutritionInsightsRoutes } from "./nutritionInsights";
import { registerPushRoutes } from "./pushNotifications";
import { registerPlaceSuggestionRoutes, requireAdmin } from "./placeSuggestionRoutes";
import { registerAccountRoutes } from "./accountRoutes";
import { registerProfilePhotoRoutes } from "./profilePhotoRoutes";
import { MAX_WATER_GLASSES, sanitizeWaterContainers } from "./supabaseData";
import { readFileSync } from "fs";
import path from "path";

const packageJson = JSON.parse(readFileSync(path.resolve(process.cwd(), "package.json"), "utf8"));
const APP_VERSION: string = packageJson.version;
const APP_BUILD: number = Number(packageJson.buildNumber) || 1;

// Zod schemas for request validation
// Unknown keys are dropped, so callers can't write other columns (email, userId, ...).
const goalSchema = z.preprocess(
  // Blank and null goals mean "not provided", as before; coercing them would save 0.
  (value) => (value === null || value === '' ? undefined : value),
  z.coerce.number().int().min(0).max(20000).optional(),
);
const goalsSchema = z.object({
  dailyCalorieGoal: goalSchema,
  dailyProteinGoal: goalSchema,
  dailyCarbGoal: goalSchema,
  dailyFatGoal: goalSchema,
  dailyWaterGoal: goalSchema,
});

const nutrientAmount = z.coerce.number().min(0).max(99999).transform(String).optional();
const mealUpdateSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).optional(),
  // Meals are stored at noon UTC on the person's calendar day, the same as when they are logged.
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
    .transform((day) => new Date(`${day}T12:00:00.000Z`))
    .refine((date) => !Number.isNaN(date.getTime()))
    .optional(),
  totalCalories: nutrientAmount,
  totalProtein: nutrientAmount,
  totalCarbs: nutrientAmount,
  totalFat: nutrientAmount,
  totalSugar: nutrientAmount,
  totalFiber: nutrientAmount,
  iron: nutrientAmount,
  calcium: nutrientAmount,
  zinc: nutrientAmount,
  magnesium: nutrientAmount,
  vitaminC: nutrientAmount,
  vitaminD: nutrientAmount,
  vitaminB12: nutrientAmount,
  folate: nutrientAmount,
});

const fastingUpdateSchema = z.object({
  planId: z.string().max(100).optional(),
  planName: z.string().max(200).optional(),
  startTime: z.coerce.date().optional(),
  targetDuration: z.number().int().positive().optional(),
  status: z.enum(['active', 'paused', 'completed', 'stopped']).optional(),
});

// Store processed webhook event IDs to prevent duplicates
const processedEventIds = new Set<string>();

// Security: Safe redirect helper to prevent open redirect attacks
function getSafeRedirectUrl(targetPath: string = ''): string {
  const baseUrl = process.env.APP_URL || 'https://www.bytewisenutritionist.com';
  return `${baseUrl}${targetPath}`;
}

function getAllowedAuthOrigins(): string[] {
  const candidates = [
    process.env.APP_URL,
    process.env.VITE_APP_URL,
    'https://www.bytewisenutritionist.com',
    'https://bytewisenutritionist.com',
  ];
  return Array.from(new Set(candidates.filter(Boolean).map((url) => String(url).replace(/\/$/, ''))));
}

function isAllowedAuthRedirect(url: string): boolean {
  if (!url || !/^https:\/\//i.test(url)) {
    return false;
  }
  return getAllowedAuthOrigins().some((origin) => url.startsWith(origin));
}


export async function registerRoutes(app: Express): Promise<Server> {
  console.log('📋 Starting route registration...');
  
  // Create and return server immediately - no blocking awaits before this point
  const server = createServer(app);
  // Health check endpoint - simplified for production
  app.get('/api/health', async (req: Request, res: Response) => {
    const { getDatabaseUrl, getSupabaseServiceKey, getSupabaseUrl, getUsdaApiKey } = await import('./env');
    const supabaseUrl = getSupabaseUrl();
    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      version: 'BETA 4.3',
      supabaseHost: (() => {
        try {
          return new URL(supabaseUrl).host;
        } catch {
          return null;
        }
      })(),
      databaseConfigured: !!getDatabaseUrl(),
      serviceRoleConfigured: !!getSupabaseServiceKey(),
      usdaKeyConfigured: getUsdaApiKey() !== 'DEMO_KEY',
      aiKeyConfigured: !!process.env.GOOGLE_API_KEY,
    });
  });

  // Additional health check at root for Railway compatibility
  app.get('/health', async (req: Request, res: Response) => {
    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      version: 'BETA 4.2'
    });
  });

  // Ready endpoint for k8s-style health checks
  app.get('/ready', async (req: Request, res: Response) => {
    res.status(200).json({
      status: 'ready',
      timestamp: new Date().toISOString()
    });
  });


  // RevenueCat webhook endpoint - capture raw body for signature verification
  app.post('/api/webhooks/revenuecat', 
    express.raw({ type: 'application/json' }), 
    async (req: Request, res: Response) => {
    try {
      console.log('🔔 Received RevenueCat webhook:', req.headers['x-revenuecat-signature'] ? '[SIGNED]' : '[UNSIGNED]');

      // Verify webhook authenticity - CRITICAL for security
      const webhookSecret = process.env.REVENUECAT_WEBHOOK_SECRET;
      const signature = req.headers['x-revenuecat-signature'] as string;
      const rawBody = req.body; // Raw bytes from express.raw middleware
      
      // Enforce webhook secret in production
      if (process.env.NODE_ENV === 'production' && !webhookSecret) {
        console.error('❌ REVENUECAT_WEBHOOK_SECRET required in production');
        return res.status(500).json({ error: 'Webhook secret not configured' });
      }
      
      if (webhookSecret) {
        if (!signature) {
          console.error('❌ Missing webhook signature');
          return res.status(401).json({ error: 'Missing signature' });
        }

        // Verify HMAC SHA256 signature over raw body
        const crypto = await import('crypto');
        const expectedSignature = crypto
          .createHmac('sha256', webhookSecret)
          .update(rawBody)
          .digest('hex');
        
        const receivedSignature = signature.replace(/^sha256=/, '');
        
        // Validate buffer lengths before comparison
        if (expectedSignature.length !== receivedSignature.length) {
          console.error('❌ Invalid signature length');
          return res.status(401).json({ error: 'Invalid signature' });
        }
        
        if (!crypto.timingSafeEqual(Buffer.from(expectedSignature, 'hex'), Buffer.from(receivedSignature, 'hex'))) {
          console.error('❌ Invalid webhook signature');
          return res.status(401).json({ error: 'Invalid signature' });
        }
        
        console.log('✅ Webhook signature verified');
      } else {
        console.warn('⚠️ No webhook secret configured - accepting unsigned webhook (development only)');
      }

      // Parse the JSON body now that signature is verified
      const webhookData = JSON.parse(rawBody.toString());
      const eventId = webhookData.event?.id;
      
      // Idempotency check for duplicate events
      if (eventId) {
        if (processedEventIds.has(eventId)) {
          console.log(`📋 Event ${eventId} already processed, skipping`);
          return res.status(200).json({ 
            status: 'success',
            message: 'Event already processed',
            eventId
          });
        }
        
        // Mark as processed
        processedEventIds.add(eventId);
        
        // Clean up old event IDs (keep last 1000 to prevent memory growth)
        if (processedEventIds.size > 1000) {
          const entries = Array.from(processedEventIds);
          const toDelete = entries.slice(0, entries.length - 1000);
          toDelete.forEach(id => processedEventIds.delete(id));
        }
        
        console.log(`📋 Processing new event ID: ${eventId}`);
      }

      // Process the webhook data
      await storage.updateSubscriptionFromWebhook(webhookData);

      // Respond to RevenueCat that webhook was processed successfully
      res.status(200).json({ 
        status: 'success',
        message: 'Webhook processed successfully',
        eventId
      });

    } catch (error) {
      console.error('❌ RevenueCat webhook processing failed:', error);
      res.status(500).json({ 
        status: 'error',
        message: 'Failed to process webhook'
      });
    }
  });

  // Detailed health check endpoint for monitoring
  app.get('/api/health/detailed', async (req: Request, res: Response) => {
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'unknown',
        auth: 'unknown',
        usda: 'unknown',
        storage: 'unknown'
      }
    };

    try {
      // Check database connection
      try {
        await storage.getPopularFoods(1);
        healthStatus.services.database = 'connected';
        healthStatus.services.storage = 'operational';
      } catch (dbError) {
        healthStatus.services.database = 'disconnected';
        healthStatus.services.storage = 'error';
        healthStatus.status = 'degraded';
      }

      // Check auth service
      try {
        if (supabaseAdmin) {
          healthStatus.services.auth = 'active';
        }
      } catch (authError) {
        healthStatus.services.auth = 'inactive';
        healthStatus.status = 'degraded';
      }

      // Check USDA service
      healthStatus.services.usda = 'available';

      // Return appropriate status code
      const statusCode = healthStatus.status === 'healthy' ? 200 : 
                        healthStatus.status === 'degraded' ? 200 : 503;
      
      res.status(statusCode).json(healthStatus);
    } catch (error) {
      res.status(503).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: 'Service check failed',
        services: healthStatus.services
      });
    }
  });

  // Auth routes
  app.get('/api/auth/user', optionalAuth, async (req: any, res: Response) => {
    const userId = req.user?.id;
    
    
    if (!userId) {
      res.json(null);
      return;
    }
    
    try {
      const user = await storage.getUser(userId);
      
      // If user exists in database, return it (id must match the authenticated Supabase user).
      if (user) {
        res.json({ ...user, id: userId });
        return;
      }
      
      // If user doesn't exist in database, fetch from Supabase
      // If user not found in database, return Supabase user data directly 
      try {
        const { data: supabaseUser, error: fetchError } = await supabaseAdmin.auth.admin.getUserById(userId);
        
        if (fetchError) {
          res.json(null);
          return;
        }
        
        if (supabaseUser?.user) {
          
          // Return user data in the expected format for frontend
          const userData = {
            id: supabaseUser.user.id,
            email: supabaseUser.user.email!,
            emailVerified: !!supabaseUser.user.email_confirmed_at,
            firstName: supabaseUser.user.user_metadata?.first_name || supabaseUser.user.user_metadata?.firstName || null,
            lastName: supabaseUser.user.user_metadata?.last_name || supabaseUser.user.user_metadata?.lastName || null,
            profileImageUrl: supabaseUser.user.user_metadata?.avatar_url || null,
            profileIcon: Math.floor(Math.random() * 2) + 1, // Random avatar: 1=male, 2=female
            createdAt: new Date(supabaseUser.user.created_at),
            updatedAt: new Date(supabaseUser.user.updated_at || supabaseUser.user.created_at),
            // Default nutrition goals from metadata or defaults
            dailyCalorieGoal: supabaseUser.user.user_metadata?.calorie_goal || 2000,
            dailyProteinGoal: 150,
            dailyCarbGoal: 200,
            dailyFatGoal: 70,
            dailyWaterGoal: 8,
            personalInfo: supabaseUser.user.user_metadata || null,
            privacySettings: null,
            notificationSettings: null,
            displaySettings: null,
          };
          
          // Important: Create/update user in local database so future updates work
          try {
            await storage.upsertUser({
              id: userData.id,
              email: userData.email,
              firstName: userData.firstName || '',
              lastName: userData.lastName || '',
              emailVerified: userData.emailVerified,
              profileIcon: userData.profileIcon
            });
          } catch (dbError) {
            // Continue anyway - we can still return the Supabase data
          }

          // Auth JWT subject is always the canonical user id (never a legacy DB row id).
          userData.id = userId;
          res.json(userData);
          return;
        } else {
        }
      } catch (createError) {
      }
      res.json(null);
    } catch (error) {
      // If database error, also try Supabase fallback
      try {
        const { data: supabaseUser, error: fetchError } = await supabaseAdmin.auth.admin.getUserById(userId);
        
        if (!fetchError && supabaseUser?.user) {
          const userData = {
            id: supabaseUser.user.id,
            email: supabaseUser.user.email!,
            emailVerified: !!supabaseUser.user.email_confirmed_at,
            firstName: supabaseUser.user.user_metadata?.first_name || supabaseUser.user.user_metadata?.firstName || null,
            lastName: supabaseUser.user.user_metadata?.last_name || supabaseUser.user.user_metadata?.lastName || null,
            profileImageUrl: supabaseUser.user.user_metadata?.avatar_url || null,
            profileIcon: Math.floor(Math.random() * 2) + 1, // Random avatar: 1=male, 2=female
            createdAt: new Date(supabaseUser.user.created_at),
            updatedAt: new Date(supabaseUser.user.updated_at || supabaseUser.user.created_at),
            dailyCalorieGoal: supabaseUser.user.user_metadata?.calorie_goal || 2000,
            dailyProteinGoal: 150,
            dailyCarbGoal: 200,
            dailyFatGoal: 70,
            dailyWaterGoal: 8,
            personalInfo: supabaseUser.user.user_metadata || null,
            privacySettings: null,
            notificationSettings: null,
            displaySettings: null,
          };
          
          // Important: Create the user in local database so future updates work
          try {
            console.log('💾 Creating user in local database from Supabase data (fallback)...');
            await storage.upsertUser({
              id: userData.id,
              email: userData.email,
              firstName: userData.firstName || '',
              lastName: userData.lastName || '',
              emailVerified: userData.emailVerified,
              profileIcon: userData.profileIcon
            });
          } catch (dbError) {
            console.log('⚠️ Failed to create user in local database (fallback):', dbError);
          }

          userData.id = userId;
          res.json(userData);
          return;
        }
      } catch (fallbackError) {
        console.log('❌ Supabase fallback failed:', fallbackError);
      }
      res.json(null);
    }
  });

  // Sign in endpoint with verified user bypass
  app.post('/api/auth/signin', async (req: Request, res: Response) => {
    try {
      const { email: rawEmail, password } = req.body;
      const email = rawEmail?.toLowerCase().trim();
      
      console.log('🔐 Sign-in attempt for:', email);
      
      // Try authentication first - let Supabase tell us if user exists and credentials are valid
      console.log('🔍 Attempting authentication with client...');
      try {
        const { data: signInData, error: signInError } = await createAuthClient().auth.signInWithPassword({
          email,
          password
        });

        if (signInError) {
          console.log('❌ Authentication failed:', signInError.message);
          const msg = signInError.message || '';
          const lower = msg.toLowerCase();

          if (
            lower.includes('email not confirmed') ||
            lower.includes('email_not_confirmed')
          ) {
            return res.status(400).json({
              message:
                'Please verify your email address before signing in. Check your email for the verification link.',
              code: 'EMAIL_NOT_VERIFIED',
              requiresVerification: true,
            });
          }

          if (
            lower.includes('invalid login credentials') ||
            lower.includes('invalid_credentials')
          ) {
            return res.status(400).json({
              message:
                'Email or password is incorrect. If you just signed up, verify your email first, or use Forgot password.',
              code: 'INVALID_CREDENTIALS',
            });
          }

          if (isSupabaseRateLimit(msg)) {
            return res.status(429).json({
              message: msg,
              code: 'RATE_LIMIT',
            });
          }

          return res.status(400).json({
            message: msg || 'Sign in failed. Please try again.',
            code: 'SIGNIN_FAILED',
          });
        }

        if (signInData?.user && signInData?.session) {
          if (!signInData.user.email_confirmed_at) {
            return res.status(400).json({
              message:
                'Please verify your email address before signing in. Check your inbox for the verification link.',
              code: 'EMAIL_NOT_VERIFIED',
              requiresVerification: true,
            });
          }

          console.log('✅ Authentication successful for:', signInData.user.email);
          console.log('✅ Returning real Supabase session with JWT tokens');

          // Ensure user exists in our database (create if doesn't exist)
          try {
            await storage.upsertUser({
              id: signInData.user.id,
              email: signInData.user.email || '',
              firstName: signInData.user.user_metadata?.firstName || '',
              lastName: signInData.user.user_metadata?.lastName || ''
            });
            console.log('✅ User record synchronized to database');
          } catch (dbError) {
            console.log('⚠️ Database sync error (non-critical):', dbError);
            // Continue even if DB sync fails - user can still use the app
          }
          
          // Return the actual Supabase session with proper JWT tokens
          return res.json({
            user: signInData.user,
            session: signInData.session
          });
        }
      } catch (authError) {
        console.log('❌ Authentication service error:', authError);
        return res.status(500).json({ 
          message: "Authentication service temporarily unavailable. Please try again.",
          code: "SERVICE_ERROR"
        });
      }

      
      // Fallback error
      console.log('❌ Unexpected sign-in state');
      return res.status(400).json({ 
        message: "Sign in failed. Please try again.",
        code: "SIGNIN_FAILED"
      });
      
    } catch (error) {
      console.log('❌ Sign-in error:', error);
      res.status(500).json({ message: "Sign in failed" });
    }
  });

  // Sign up endpoint with email verification requirement
  app.post('/api/auth/signup', async (req: Request, res: Response) => {
    try {
      const { email: rawEmail, password } = req.body;
      const email = rawEmail?.toLowerCase().trim(); // Normalize email case

      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required.', code: 'AUTH_ERROR' });
      }
      
      console.log('📝 Sign-up attempt for:', email);
      console.log('🔐 Service key available:', !!supabaseAdmin);

      const {
        findAuthUserByEmail,
        removeOrphanPublicProfilesForEmail,
      } = await import('./supabaseData');

      const existingAuthUser = await findAuthUserByEmail(email);
      if (existingAuthUser) {
        return res.status(400).json({
          message:
            'An account with this email already exists. Sign in instead, or use Forgot password to set a new password.',
          code: 'ACCOUNT_EXISTS',
        });
      }

      const removedOrphans = await removeOrphanPublicProfilesForEmail(email);
      if (removedOrphans > 0) {
        console.log(`🧹 Removed ${removedOrphans} orphan public profile(s) before sign-up for:`, email);
      }

      const runSignUp = () =>
        createAuthClient().auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: getSafeRedirectUrl('/auth/confirm'),
          },
        });

      let { data, error } = await runSignUp();

      if (error) {
        if (isSupabaseRateLimit(error.message)) {
          return res.status(429).json({
            message: error.message,
            code: 'RATE_LIMIT',
          });
        }

        const lower = error.message.toLowerCase();
        const isProfileConflict =
          lower.includes('database error') ||
          lower.includes('unique constraint') ||
          lower.includes('duplicate key');

        if (isProfileConflict) {
          const removedAgain = await removeOrphanPublicProfilesForEmail(email);
          console.log('🔁 Sign-up profile conflict, orphan cleanup removed:', removedAgain);
          ({ data, error } = await runSignUp());
        }
      }
      
      if (error) {
        console.log('❌ Sign-up error:', error.message);
        if (isSupabaseRateLimit(error.message)) {
          return res.status(429).json({
            message: error.message,
            code: 'RATE_LIMIT',
          });
        }
        const lower = error.message.toLowerCase();
        let code = 'AUTH_ERROR';
        let message = error.message;
        if (
          lower.includes('already registered') ||
          lower.includes('user already exists')
        ) {
          code = 'ACCOUNT_EXISTS';
          message =
            'An account with this email already exists. Sign in instead, or use Forgot password to set a new password.';
        } else if (
          lower.includes('database error') ||
          lower.includes('unique constraint') ||
          lower.includes('duplicate key')
        ) {
          code = 'ACCOUNT_EXISTS';
          message =
            'This email is already tied to an account. Use Sign in, or Forgot password if you need to reset your password.';
        }
        return res.status(400).json({ message, code });
      }
      
      console.log('✅ User created:', data.user?.email, 'Confirmed:', !!data.user?.email_confirmed_at);

      if (data.user?.id) {
        try {
          const { upsertUserViaSupabase } = await import('./supabaseData');
          await upsertUserViaSupabase({
            id: data.user.id,
            email: data.user.email,
            emailVerified: !!data.user.email_confirmed_at,
          });
        } catch (profileError) {
          console.warn('Signup profile sync (non-blocking):', profileError);
        }
      }

      // "Confirm email" disabled in Supabase Auth: user is auto-confirmed and gets a session now.
      if (data.session && data.user?.email_confirmed_at) {
        return res.json({
          requiresVerification: false,
          email,
          session: {
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
          },
        });
      }

      console.log('📧 User created successfully, email verification required');

      res.json({
        user: null,
        session: null,
        message: "Account created! Please check your email for a verification link. You must click the link to activate your account before signing in.",
        requiresVerification: true,
        email: email
      });
    } catch (error) {
      res.status(500).json({ message: "Sign up failed" });
    }
  });

  // Email verification callback endpoint
  app.get('/api/auth/verify-email', async (req: Request, res: Response) => {
    try {
      const { token_hash, type, next } = req.query;
      
      console.log('🔗 Verification callback received:', { type, hasToken: !!token_hash, next });
      
      if (type === 'email_change_confirm' || type === 'signup' || type === 'invite') {
        // Handle email confirmation, signup verification, and invites
        let verifyType = 'signup';
        if (type === 'email_change_confirm') verifyType = 'email_change';
        if (type === 'invite') verifyType = 'invite';
        
        const { data, error } = await createAuthClient().auth.verifyOtp({
          token_hash: token_hash as string,
          type: verifyType as any
        });
        
        if (error) {
          console.log('❌ Email verification failed:', error.message);
          return res.redirect(getSafeRedirectUrl(`?verified=false&error=${encodeURIComponent(error.message)}`));
        }
        
        if (data.user) {
          console.log('✅ User verified successfully:', data.user.email);
          // Store verified user in our database
          try {
            await storage.upsertUser({
              id: data.user.id,
              email: data.user.email,
              firstName: data.user.user_metadata?.first_name || '',
              lastName: data.user.user_metadata?.last_name || '',
            });
            console.log('✅ User stored in database');
          } catch (dbError) {
            console.log('💥 Error storing verified user:', dbError);
          }
        }
        
        return res.redirect(getSafeRedirectUrl('?verified=true&message=Email verified successfully! You can now sign in.'));
      }
      
      // Handle generic email confirmation (fallback)
      if (token_hash) {
        console.log('🔄 Attempting generic email confirmation...');
        try {
          const { data, error } = await createAuthClient().auth.verifyOtp({
            token_hash: token_hash as string,
            type: 'email'
          });
          
          if (!error && data.user) {
            console.log('✅ Generic verification successful:', data.user.email);
            try {
              await storage.upsertUser({
                id: data.user.id,
                email: data.user.email,
                firstName: data.user.user_metadata?.first_name || '',
                lastName: data.user.user_metadata?.last_name || '',
              });
            } catch (dbError) {
              console.log('💥 Error storing user:', dbError);
            }
            return res.redirect(getSafeRedirectUrl('?verified=true&message=Email verified successfully!'));
          }
        } catch (fallbackError) {
          console.log('⚠️ Generic verification also failed:', fallbackError);
        }
      }
      
      console.log('❌ No valid verification parameters found');
      res.redirect(getSafeRedirectUrl('?verified=false&error=Invalid verification link'));
    } catch (error) {
      console.log('💥 Verification callback error:', error);
      res.redirect(getSafeRedirectUrl('?verified=false&error=Verification failed'));
    }
  });

  // Sign out endpoint
  app.post('/api/auth/signout', async (req: Request, res: Response) => {
    try {
      // The app ends its own session with Supabase; this only revokes the token the caller sent.
      const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
      if (token) {
        await supabaseAdmin.auth.admin.signOut(token, 'local');
      }
      res.json({ message: "Signed out successfully" });
    } catch (error) {
      res.status(500).json({ message: "Sign out failed" });
    }
  });

  app.post('/api/auth/ensure-profile', isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user?.id as string;
      const email = req.user?.email as string | undefined;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const { upsertUserViaSupabase } = await import('./supabaseData');
      const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(userId);
      const meta = authUser?.user?.user_metadata || {};

      await upsertUserViaSupabase({
        id: userId,
        email: email || authUser?.user?.email,
        firstName: meta.first_name || meta.firstName || null,
        lastName: meta.last_name || meta.lastName || null,
        emailVerified: !!authUser?.user?.email_confirmed_at,
      });

      res.json({ ok: true });
    } catch (error: any) {
      console.error('ensure-profile failed:', error?.message || error);
      res.status(500).json({
        message: error?.message || 'Could not sync profile to database',
        code: 'SERVICE_ERROR',
      });
    }
  });

  app.post('/api/auth/resend-verification', async (req: Request, res: Response) => {
    try {
      const email = req.body?.email?.toLowerCase?.().trim();

      if (!email) {
        return res.status(400).json({ message: 'Email is required' });
      }

      const { error } = await createAuthClient().auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: getSafeRedirectUrl('/auth/confirm'),
        },
      });

      if (error) {
        console.error('Resend verification error:', error.message);
        if (isSupabaseRateLimit(error.message)) {
          return res.status(429).json({ message: error.message, code: 'RATE_LIMIT' });
        }
        return res.status(400).json({ message: error.message });
      }

      res.json({ message: 'Verification email sent' });
    } catch (error) {
      console.error('Resend verification failed:', error);
      res.status(500).json({ message: 'Failed to resend verification email', code: 'SERVICE_ERROR' });
    }
  });

  // Password reset endpoint
  app.post('/api/auth/reset-password', async (req: Request, res: Response) => {
    try {
      const { email: rawEmail, redirectTo: clientRedirect } = req.body as {
        email?: string;
        redirectTo?: string;
      };

      const email = rawEmail?.toLowerCase().trim();

      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      const redirectTo =
        typeof clientRedirect === 'string' && isAllowedAuthRedirect(clientRedirect)
          ? clientRedirect
          : getSafeRedirectUrl('/auth/confirm');

      const { error } = await createAuthClient().auth.resetPasswordForEmail(email, {
        redirectTo,
      });

      if (error) {
        console.error('Password reset email error:', error.message);
        if (isSupabaseRateLimit(error.message)) {
          return res.status(429).json({ message: error.message, code: 'RATE_LIMIT' });
        }
        return res.status(400).json({ message: error.message });
      }

      res.json({ message: "Password reset email sent successfully" });
    } catch (error) {
      console.error('Password reset failed:', error);
      res.status(500).json({ message: "Password reset failed" });
    }
  });

  // Update password endpoint
  app.post('/api/auth/update-password', isAuthenticated, async (req: any, res: Response) => {
    try {
      const { newPassword } = req.body;
      
      if (typeof newPassword !== 'string' || newPassword.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }
      
      const { error } = await supabaseAdmin.auth.admin.updateUserById(req.user.id, {
        password: newPassword
      });
      
      if (error) {
        return res.status(400).json({ message: error.message });
      }
      
      res.json({ message: "Password updated successfully" });
    } catch (error) {
      res.status(500).json({ message: "Password update failed" });
    }
  });

  // Data restoration endpoint - get all user data from database
  app.get('/api/user/restore-data', optionalAuth, async (req: any, res: Response) => {
    try {
      const userId = req.user?.id;
      
      if (!userId) {
        return res.json({ 
          success: true, 
          data: {}, 
          message: "No user authenticated - using local storage only" 
        });
      }
      
      // Fetch all user data from database
      const [
        userProfile,
        meals,
        recipes,
        waterIntake,
        achievements
      ] = await Promise.all([
        storage.getUser(userId),
        storage.getUserMeals(userId),
        storage.getUserRecipes(userId),
        storage.getUserWaterIntake(userId, new Date()),
        storage.getUserAchievements(userId)
      ]);
      
      // Return structured data for restoration
      res.json({
        success: true,
        data: {
          userProfile,
          meals: meals || [],
          recipes: recipes || [],
          waterIntake: waterIntake || [],
          achievements: achievements || [],
          calorieGoal: userProfile?.dailyCalorieGoal || 2200,
          proteinGoal: userProfile?.dailyProteinGoal || 120,
          carbGoal: userProfile?.dailyCarbGoal || 300,
          fatGoal: userProfile?.dailyFatGoal || 70,
          waterGoal: userProfile?.dailyWaterGoal || 8
        },
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      res.status(500).json({ 
        message: "Failed to restore data",
        error: error.message 
      });
    }
  });
  
  // Data synchronization endpoint
  app.post('/api/user/sync-data', optionalAuth, async (req: any, res: Response) => {
    try {
      const userId = req.user?.id;
      const { key, data, timestamp } = req.body;
      
      if (!key || !data) {
        return res.status(400).json({ message: "Missing required fields" });
      }
      
      // Store data based on key type
      let itemsBackedUp = 0;
      const breakdown: any = {};
      
      // If user is authenticated, save to database
      if (userId) {
        switch(key) {
          case 'meals':
            if (Array.isArray(data)) {
              for (const meal of data) {
                try {
                  // Fix date handling for migration: Parse date string as noon UTC to prevent timezone drift
                  let mealDate;
                  if (meal.date) {
                    if (typeof meal.date === 'string' && meal.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
                      mealDate = new Date(`${meal.date}T12:00:00.000Z`);
                    } else {
                      mealDate = new Date(meal.date);
                    }
                  } else {
                    mealDate = new Date();
                  }
                  
                  await storage.createMeal({
                    userId,
                    date: mealDate,
                    mealType: meal.mealType || 'meal',
                    name: meal.name || 'Unnamed meal',
                    totalCalories: meal.calories?.toString() || '0',
                    totalProtein: meal.protein?.toString() || '0',
                    totalCarbs: meal.carbs?.toString() || '0',
                    totalFat: meal.fat?.toString() || '0'
                  });
                  itemsBackedUp++;
                } catch (err) {
                  // Skip duplicate meals
                }
              }
              breakdown.meals = itemsBackedUp;
            }
            break;
            
          case 'recipes':
            if (Array.isArray(data)) {
              for (const recipe of data) {
                try {
                  await storage.createRecipe({
                    userId,
                    name: recipe.name || 'Unnamed recipe',
                    servings: recipe.servings || 1
                  });
                  itemsBackedUp++;
                } catch (err) {
                  // Skip duplicate recipes
                }
              }
              breakdown.recipes = itemsBackedUp;
            }
            break;
            
          case 'waterIntake':
            if (Array.isArray(data)) {
              for (const intake of data) {
                try {
                  await storage.upsertWaterIntake({
                    userId,
                    date: new Date(intake.date || new Date()),
                    glasses: intake.glasses || 0
                  });
                  itemsBackedUp++;
                } catch (err) {
                  // Skip duplicate entries
                }
              }
              breakdown.waterIntake = itemsBackedUp;
            }
            break;
            
          case 'userProfile':
            if (typeof data === 'object') {
              await storage.updateUserProfile(userId, {
                firstName: data.firstName,
                lastName: data.lastName,
                personalInfo: data.personalInfo,
                notificationSettings: data.notificationSettings,
                privacySettings: data.privacySettings
              });
              itemsBackedUp = 1;
              breakdown.profile = 1;
            }
            break;
            
          case 'calorieGoal':
          case 'proteinGoal':
          case 'carbGoal':
          case 'fatGoal':
          case 'waterGoal':
            const goals: any = {};
            if (key === 'calorieGoal') goals.dailyCalorieGoal = parseInt(data);
            if (key === 'proteinGoal') goals.dailyProteinGoal = parseInt(data);
            if (key === 'carbGoal') goals.dailyCarbGoal = parseInt(data);
            if (key === 'fatGoal') goals.dailyFatGoal = parseInt(data);
            if (key === 'waterGoal') goals.dailyWaterGoal = parseInt(data);
            
            await storage.updateUserGoals(userId, goals);
            itemsBackedUp = 1;
            breakdown.goals = 1;
            break;
        }
      }
      
      res.json({ 
        success: true, 
        itemsBackedUp,
        breakdown,
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      res.status(500).json({ 
        message: "Failed to sync data",
        error: error.message 
      });
    }
  });

  // Meals API for logger
  app.post('/api/meals/logged', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "User not found" });
      return;
    }
    
    try {
      
      // Create meal entry with micronutrients
      // Fix date handling: Parse date string as noon UTC to prevent timezone drift
      let mealDate;
      if (req.body.date) {
        // If date is in YYYY-MM-DD format, parse as noon UTC to prevent timezone drift
        if (typeof req.body.date === 'string' && req.body.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
          mealDate = new Date(`${req.body.date}T12:00:00.000Z`);
        } else {
          mealDate = new Date(req.body.date);
        }
      } else {
        mealDate = new Date();
      }
      
      console.log(`🍽️ Creating meal with date: ${req.body.date} → ${mealDate.toISOString()}`);
      
      const meal = await storage.createMeal({
        userId,
        date: mealDate,
        mealType: req.body.mealType || 'meal',
        name: req.body.name,
        totalCalories: req.body.totalCalories ? req.body.totalCalories.toString() : '0',
        totalProtein: req.body.totalProtein ? req.body.totalProtein.toString() : '0',
        totalCarbs: req.body.totalCarbs ? req.body.totalCarbs.toString() : '0',
        totalFat: req.body.totalFat ? req.body.totalFat.toString() : '0',
        totalSugar: req.body.totalSugar ? req.body.totalSugar.toString() : '0',
        totalFiber: req.body.totalFiber ? req.body.totalFiber.toString() : '0',
        // Include micronutrients from CalorieCalculator
        iron: req.body.iron ? req.body.iron.toString() : '0',
        calcium: req.body.calcium ? req.body.calcium.toString() : '0',
        zinc: req.body.zinc ? req.body.zinc.toString() : '0',
        magnesium: req.body.magnesium ? req.body.magnesium.toString() : '0',
        vitaminC: req.body.vitaminC ? req.body.vitaminC.toString() : '0',
        vitaminD: req.body.vitaminD ? req.body.vitaminD.toString() : '0',
        vitaminB12: req.body.vitaminB12 ? req.body.vitaminB12.toString() : '0',
        folate: req.body.folate ? req.body.folate.toString() : '0'
      });

      // Check for new achievements after meal logging
      const newAchievements = await storage.checkAndCreateAchievements(userId);
      
      res.json({ 
        success: true, 
        meal,
        newAchievements: newAchievements.length > 0 ? newAchievements : undefined
      });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to log meal" });
    }
  });

  app.get('/api/meals/logged', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "User not found" });
      return;
    }
    
    try {
      const meals = await storage.getUserMeals(userId);
      res.json(meals);
    } catch (error: any) {
      // Meal retrieval error handled by response
      res.status(500).json({ message: "Failed to retrieve meals" });
    }
  });

  // Achievement API routes - using same auth middleware as daily-stats
  app.get('/api/achievements', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    // Getting achievements for user
    
    try {
      const achievements = await storage.getUserAchievements(userId);
      // Found user achievements
      res.json({ achievements });
    } catch (error: any) {
      console.error('Failed to retrieve achievements:', error);
      res.status(500).json({ message: "Failed to retrieve achievements" });
    }
  });

  app.post('/api/achievements/check', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    // Checking achievements for user
    
    try {
      const newAchievements = await storage.checkAndCreateAchievements(userId);
      // Created new achievements
      res.json({ 
        newAchievements,
        message: newAchievements.length > 0 ? 'New achievements unlocked!' : 'No new achievements'
      });
    } catch (error: any) {
      console.error('Failed to check achievements:', error);
      res.status(500).json({ message: "Failed to check achievements" });
    }
  });

  // User statistics API for awards page
  app.get('/api/user/statistics', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    // Getting user statistics
    
    try {
      const achievements = await storage.getUserAchievements(userId);
      const totalPoints = achievements.reduce((sum, achievement) => {
        // Extract points from achievement title/description or default values
        if (achievement.achievementType.includes('first_day')) return sum + 10;
        if (achievement.achievementType.includes('calorie_goal')) return sum + 15;
        if (achievement.achievementType.includes('protein_goal')) return sum + 10;
        if (achievement.achievementType.includes('three_meals')) return sum + 20;
        if (achievement.achievementType.includes('five_day')) return sum + 25;
        if (achievement.achievementType.includes('fast')) return sum + 15;
        return sum + 10; // default points
      }, 0);
      
      // Calculate streak from recent meals
      const today = new Date();
      const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const recentMeals = await db
        .select()
        .from(meals)
        .where(
          and(
            eq(meals.userId, userId),
            gte(meals.date, sevenDaysAgo)
          )
        );
      
      const daysWithMeals = new Set(
        recentMeals.map((meal: any) => meal.date.toISOString().split('T')[0])
      ).size;

      // User stats calculated

      res.json({
        totalPoints,
        achievementsUnlocked: achievements.length,
        currentStreak: daysWithMeals,
        longestStreak: Math.max(daysWithMeals, 0)
      });
    } catch (error: any) {
      console.error('Failed to retrieve user statistics:', error);
      res.status(500).json({ message: "Failed to retrieve user statistics" });
    }
  });

  // Recipe library
  app.get('/api/recipes', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'User not found' });
    }
    try {
      const userRecipes = await storage.getUserRecipes(userId);
      res.json({ recipes: userRecipes });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to load recipes', error: error.message });
    }
  });

  app.get('/api/recipes/:id', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'User not found' });
    }
    try {
      const recipe = await storage.getRecipeById(Number(req.params.id));
      if (!recipe || recipe.userId !== userId) {
        return res.status(404).json({ message: 'Recipe not found' });
      }
      res.json(recipe);
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to load recipe', error: error.message });
    }
  });

  app.post('/api/recipes', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'User not found' });
    }
    try {
      const recipe = await storage.createRecipe({
        userId,
        name: req.body.name,
        description: req.body.description || '',
        servings: Number(req.body.servings) || 1,
        instructions: req.body.instructions || '',
      });

      if (req.body.totalCalories || req.body.totalProtein || req.body.totalCarbs || req.body.totalFat) {
        await storage.updateRecipeNutrition(recipe.id, {
          totalCalories: String(req.body.totalCalories || 0),
          totalProtein: String(req.body.totalProtein || 0),
          totalCarbs: String(req.body.totalCarbs || 0),
          totalFat: String(req.body.totalFat || 0),
          totalFiber: String(req.body.totalFiber || 0),
          totalSugar: String(req.body.totalSugar || 0),
          totalSodium: String(req.body.totalSodium || 0),
        });
      }

      const saved = await storage.getRecipeById(recipe.id);
      res.json({ success: true, recipe: saved || recipe });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to create recipe', error: error.message });
    }
  });

  app.delete('/api/recipes/:id', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'User not found' });
    }
    try {
      const recipe = await storage.getRecipeById(Number(req.params.id));
      if (!recipe || recipe.userId !== userId) {
        return res.status(404).json({ message: 'Recipe not found' });
      }
      await storage.deleteRecipe(recipe.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to delete recipe', error: error.message });
    }
  });

  app.post('/api/recipes/:id/log', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'User not found' });
    }
    try {
      const recipe = await storage.getRecipeById(Number(req.params.id));
      if (!recipe || recipe.userId !== userId) {
        return res.status(404).json({ message: 'Recipe not found' });
      }

      let mealDate = new Date();
      if (typeof req.body.date === 'string' && req.body.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
        mealDate = new Date(`${req.body.date}T12:00:00.000Z`);
      }

      // Recipe totals cover every serving. App versions that don't send `servings` log the whole recipe.
      const eaten = Number(req.body.servings);
      const share = eaten > 0 ? eaten / Math.max(1, recipe.servings || 1) : 1;
      const portion = (total: string | null) => (Number(total || 0) * share).toFixed(2);

      const meal = await storage.createMeal({
        userId,
        date: mealDate,
        mealType: req.body.mealType || 'meal',
        name: recipe.name,
        totalCalories: portion(recipe.totalCalories),
        totalProtein: portion(recipe.totalProtein),
        totalCarbs: portion(recipe.totalCarbs),
        totalFat: portion(recipe.totalFat),
        totalSugar: portion(recipe.totalSugar),
      });

      res.json({ success: true, meal });
    } catch (error: any) {
      res.status(500).json({ message: 'Failed to log recipe', error: error.message });
    }
  });

  // AI Food Analysis Routes
  app.post('/api/objects/upload', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { contentType } = req.body;
      const { supabaseStorageService } = await import('./supabaseStorage');
      const uploadURL = await supabaseStorageService.getObjectEntityUploadURL(contentType);
      res.json({ uploadURL });
    } catch (error: any) {
      console.error('❌ Error getting upload URL:', error.message, error.stack);
      res.status(500).json({ error: 'Failed to get upload URL', details: error.message });
    }
  });

  // Track successful photo uploads (requires authentication for privacy compliance)
  app.post('/api/objects/track-upload', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    
    if (!userId) {
      res.status(401).json({ message: "User not found" });
      return;
    }

    try {
      const { fileName, storagePath, storageUrl, mimeType, fileSize, analysisId } = req.body;
      
      if (!fileName || !storagePath || !storageUrl || !mimeType) {
        res.status(400).json({ 
          success: false,
          message: "fileName, storagePath, storageUrl, and mimeType are required" 
        });
        return;
      }

      console.log(`📸 Tracking photo upload for user: ${userId.substring(0, 8)}... - ${fileName}`);
      
      // Insert photo record into database for tracking and future deletion
      const [photoRecord] = await db
        .insert(userPhotos)
        .values({
          userId,
          fileName,
          storagePath,
          storageUrl,
          mimeType,
          fileSize: fileSize || null,
          analysisId: analysisId || null,
          uploadedAt: new Date()
        })
        .returning();
      
      console.log(`✅ Photo tracked successfully: ID ${photoRecord.id}, File: ${fileName}`);
      
      res.json({
        success: true,
        message: "Photo upload tracked successfully",
        photoRecord: {
          id: photoRecord.id,
          fileName: photoRecord.fileName,
          uploadedAt: photoRecord.uploadedAt
        }
      });
    } catch (error) {
      console.error("❌ Error tracking photo upload:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to track photo upload" 
      });
    }
  });

  // Reads the foods in a photo sent as the request body. The photo is passed to the vision model and not stored.
  app.post(
    '/api/ai/analyze-photo',
    perClientLimit(10),
    isAuthenticated,
    express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '6mb' }),
    async (req: Request, res: Response) => {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ message: 'Send a JPEG, PNG or WebP photo.' });
      }
      const unavailable = 'Photo reading is unavailable right now. Try again later, or search for the food instead.';
      try {
        const { analyzeFoodImage } = await import('./aiService');
        const result = await analyzeFoodImage({ data: req.body, mimeType: req.headers['content-type']!.split(';')[0] });
        if (result.isFallback) return res.status(503).json({ message: unavailable });
        res.json({ foods: result.identifiedFoods });
      } catch (error) {
        console.error('Photo analysis failed:', error);
        if (String(error).includes('MISSING_CREDENTIALS')) return res.status(503).json({ message: unavailable });
        res.status(502).json({ message: "That photo couldn't be read. Try again, or search for the food instead." });
      }
    },
  );

  // AI food analysis endpoint
  app.post('/api/ai/analyze-food', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { imageUrl } = req.body;
      
      if (!imageUrl) {
        return res.status(400).json({ 
          error: 'MISSING_IMAGE_URL',
          message: 'Image URL is required. Please upload an image first.',
          details: 'Expected: { "imageUrl": "https://..." }'
        });
      }


      // With Gemini Vision, we pass the storage URL directly as it downloads the image internally
      
      // Add validation for empty analysis results
      const { analyzeFoodImage } = await import('./aiService');
      const aiResult = await analyzeFoodImage(imageUrl);

      if (aiResult.isFallback) {
        return res.status(503).json({
          error: 'AI_UNAVAILABLE',
          reason: aiResult.fallbackReason,
          message: 'AI food analysis is temporarily unavailable. Please try again later or add the food manually.'
        });
      }

      // Handle case where no foods are identified
      if (!aiResult.identifiedFoods || aiResult.identifiedFoods.length === 0) {
        return res.json({
          imageUrl,
          identifiedFoods: [],
          totalNutrition: { calories: 0, protein: 0, carbs: 0, fat: 0 },
          analysisTime: aiResult.analysisTime,
          message: "No food items were detected in this image. Please try a different photo with clear food items."
        });
      }
      
      // The Gemini AI service already includes nutrition data in identifiedFoods
      const identifiedFoods = aiResult.identifiedFoods.map(food => ({
        name: food.name,
        confidence: food.confidence,
        portion: food.portion,
        estimatedGrams: food.estimatedGrams,
        calories: food.calories || 0,
        protein: food.protein || 0,
        carbs: food.carbs || 0,
        fat: food.fat || 0,
        fiber: food.fiber || 0,
        sugar: food.sugar || 0,
        sodium: food.sodium || 0,
        // Include micronutrients from AI analysis
        iron: food.iron || 0,
        calcium: food.calcium || 0,
        zinc: food.zinc || 0,
        magnesium: food.magnesium || 0,
        vitaminC: food.vitaminC || 0,
        vitaminD: food.vitaminD || 0,
        vitaminB12: food.vitaminB12 || 0,
        folate: food.folate || 0,
      }));

      // Calculate total nutrition including micronutrients
      const totalNutrition = identifiedFoods.reduce(
        (total, food) => ({
          calories: total.calories + food.calories,
          protein: total.protein + food.protein,
          carbs: total.carbs + food.carbs,
          fat: total.fat + food.fat,
          fiber: total.fiber + food.fiber,
          sugar: total.sugar + food.sugar,
          sodium: total.sodium + food.sodium,
          // Aggregate micronutrients
          iron: total.iron + food.iron,
          calcium: total.calcium + food.calcium,
          zinc: total.zinc + food.zinc,
          magnesium: total.magnesium + food.magnesium,
          vitaminC: total.vitaminC + food.vitaminC,
          vitaminD: total.vitaminD + food.vitaminD,
          vitaminB12: total.vitaminB12 + food.vitaminB12,
          folate: total.folate + food.folate,
        }),
        { 
          calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0,
          iron: 0, calcium: 0, zinc: 0, magnesium: 0,
          vitaminC: 0, vitaminD: 0, vitaminB12: 0, folate: 0
        }
      );

      const result = {
        imageUrl,
        identifiedFoods,
        totalNutrition,
        analysisTime: aiResult.analysisTime
      };


      res.json(result);
    } catch (error: any) {
      console.error('❌ Food analysis failed with detailed error:');
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      console.error('Full error object:', error);
      
      // Send a more detailed error response
      const errorMessage = error.message || 'Food analysis failed';
      res.status(500).json({ 
        error: errorMessage,
        details: 'Please check the server logs for more information'
      });
    }
  });

  // Calculate calories API with real USDA integration (no auth required)
  app.post('/api/calculate-calories', optionalAuth, async (req: any, res: Response) => {
    try {
      const { ingredient, measurement } = req.body;
      
      console.log('🍭 Calorie calculation request:', { ingredient, measurement });
      
      // Validate input
      if (!ingredient && !measurement) {
        return res.status(400).json({ 
          error: 'Missing required fields: ingredient and measurement' 
        });
      }
      
      // Use real USDA service for calorie calculation
      const { usdaService } = await import('./services/usdaService');
      const calorieData = await usdaService.calculateIngredientCalories(
        ingredient || 'unknown', 
        measurement || '1 serving'
      );
      
      console.log('🍭 Calorie calculation result:', {
        ingredient: calorieData.ingredient,
        measurement: calorieData.measurement,
        calories: calorieData.estimatedCalories,
        hasPortionInfo: !!calorieData.portionInfo,
        portionWarning: calorieData.portionInfo?.warning || 'No warning',
        portionSuggestion: calorieData.portionInfo?.suggestion || 'No suggestion'
      });
      
      res.json(calorieData);
    } catch (error: any) {
      console.error('❌ Calorie calculation error:', error.message);
      // Calorie calculation error handled by response
      res.status(500).json({ 
        error: 'Failed to calculate calories',
        message: error?.message || 'Unknown error occurred'
      });
    }
  });

  // User profile update endpoint (legacy)
  app.put('/api/auth/user/update', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "User not found" });
      return;
    }
    
    try {
      const { name, email, phone, birthDate, location, height, weight, activityLevel, goals } = req.body;
      
      // Parse the name field into firstName and lastName
      const [firstName = '', lastName = ''] = (name || '').split(' ');
      
      // Create personal info object
      const personalInfo = {
        phone,
        birthDate,
        location,
        height,
        weight,
        activityLevel,
        goals
      };
      
      // Update user profile information
      const updatedUser = await storage.updateUserProfile(userId, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        personalInfo
      });
      
      res.json({ success: true, user: updatedUser });
    } catch (error) {
      console.error('Profile update error:', error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // User profile update endpoint (used by UserSettingsManager)
  app.put('/api/user/profile', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "User not found" });
      return;
    }
    
    try {
      const { firstName, lastName, personalInfo, profileIcon } = req.body;
      
      console.log('🔄 Profile update request:', {
        userId: userId.substring(0, 8) + '...',
        firstName: firstName?.trim() || '(empty)',
        lastName: lastName?.trim() || '(empty)', 
        profileIcon: profileIcon || 'not provided',
        personalInfo: personalInfo ? Object.keys(personalInfo) : 'none'
      });
      
      // Only touch fields the client sent, so partial saves don't wipe other data.
      const profileUpdateData: any = {};
      if (typeof firstName === 'string') profileUpdateData.firstName = firstName.trim();
      if (typeof lastName === 'string') profileUpdateData.lastName = lastName.trim();
      if (personalInfo && typeof personalInfo === 'object') profileUpdateData.personalInfo = personalInfo;
      if (profileIcon !== undefined && profileIcon !== null) profileUpdateData.profileIcon = profileIcon;
      
      const updatedUser = await storage.updateUserProfile(userId, profileUpdateData);
      
      console.log('✅ Profile updated successfully:', {
        userId: userId.substring(0, 8) + '...',
        updatedFields: Object.keys({ firstName, lastName, personalInfo }).filter(k => req.body[k] !== undefined),
        hasUpdatedUser: !!updatedUser,
        updatedUserId: updatedUser?.id?.substring(0, 8) + '...' || 'none'
      });
      
      res.json({ 
        success: true, 
        user: updatedUser,
        itemsUpdated: Object.keys(req.body).length,
        message: "Profile updated successfully"
      });
    } catch (error: any) {
      console.error('❌ Profile update error:', error);
      console.error('Error stack:', error.stack);
      res.status(500).json({ 
        message: error?.message || "Failed to update profile" 
      });
    }
  });

  // User goals update endpoint
  app.put('/api/user/goals', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "User not found" });
      return;
    }
    
    try {
      const parsed = goalsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid goals", details: parsed.error.errors });
      }
      const goals = parsed.data;
      
      console.log('🎯 Goals update request:', {
        userId: userId.substring(0, 8) + '...',
        goals: goals,
        goalKeys: Object.keys(goals)
      });
      
      // Update user goals
      const updatedUser = await storage.updateUserGoals(userId, goals);
      
      console.log('✅ Goals updated successfully:', {
        userId: userId.substring(0, 8) + '...',
        hasUpdatedUser: !!updatedUser,
        updatedUserId: updatedUser?.id?.substring(0, 8) + '...' || 'none',
        updatedGoals: goals
      });
      
      res.json({ 
        success: true, 
        user: updatedUser,
        updatedGoals: goals,
        message: "Goals updated successfully"
      });
    } catch (error: any) {
      console.error('❌ Goals update error:', error);
      console.error('Error stack:', error.stack);
      res.status(500).json({ 
        message: error?.message || "Failed to update goals" 
      });
    }
  });

  // Delete individual meal endpoint
  app.patch('/api/meals/:id', isAuthenticated, async (req: any, res: Response) => {
    const mealId = Number(req.params.id);
    const changes = mealUpdateSchema.safeParse(req.body);
    if (!Number.isInteger(mealId) || !changes.success || Object.keys(changes.data).length === 0) {
      res.status(400).json({ message: "Those meal changes aren't valid" });
      return;
    }

    try {
      const meal = await storage.updateMeal(mealId, req.user.id, changes.data);
      if (!meal) {
        res.status(404).json({ message: "Meal not found" });
        return;
      }
      res.json({ success: true, meal });
    } catch (error) {
      console.error("Error updating meal:", error);
      res.status(500).json({ message: "Failed to update meal" });
    }
  });

  app.delete('/api/meals/:id', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    const mealId = req.params.id;
    
    if (!userId) {
      res.status(401).json({ message: "User not found" });
      return;
    }
    
    if (!mealId) {
      res.status(400).json({ message: "Meal ID required" });
      return;
    }
    
    try {
      console.log(`🗑️ Deleting meal ID: ${mealId} for user: ${userId.substring(0, 8)}...`);
      
      // Pass userId for security verification
      await storage.deleteMeal(parseInt(mealId), userId);
      
      console.log(`✅ Meal ${mealId} deleted successfully for user: ${userId.substring(0, 8)}...`);
      res.json({ success: true, message: "Meal deleted successfully" });
    } catch (error) {
      console.error("Error deleting meal:", error);
      res.status(500).json({ success: false, message: "Failed to delete meal" });
    }
  });

  registerProfilePhotoRoutes(app);
  registerAccountRoutes(app);

  // User data deletion endpoint
  app.delete('/api/user/delete-data', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "User not found" });
      return;
    }
    
    try {
      console.log(`🗑️ Delete all data request from user: ${userId.substring(0, 8)}...`);
      
      // Delete all user data but keep the user account
      const result = await storage.deleteAllUserData(userId);
      
      const totalDeleted = Object.values(result.counts).reduce((sum, count) => sum + count, 0);
      
      console.log(`✅ Successfully processed delete request for user: ${userId.substring(0, 8)}...`);
      console.log(`📊 Final deletion counts:`, result.counts);
      
      res.json({ 
        success: true, 
        message: `All data deleted successfully. Removed ${totalDeleted} records.`,
        counts: result.counts
      });
    } catch (error) {
      console.error(`❌ Failed to delete user data:`, error);
      res.status(500).json({ message: "Failed to delete data" });
    }
  });

  // Search USDA Foods API
  app.get('/api/foods/search', async (req, res) => {
    try {
      const { q: query, limit = 25 } = req.query;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ message: "Query parameter 'q' is required" });
      }
      
      const { usdaService } = await import('./services/usdaService');
      const foods = await usdaService.searchFoods(query, parseInt(limit as string));
      
      res.json({
        query,
        totalResults: foods.length,
        foods: foods.map(food => ({
          fdcId: food.fdcId,
          description: food.description,
          dataType: food.dataType,
          brandOwner: food.brandOwner,
          foodCategory: food.foodCategory,
          nutrients: food.foodNutrients?.slice(0, 10) || [] // Return limited nutrients
        }))
      });
    } catch (error: any) {
      console.error('Food search API error:', error);
      res.status(500).json({ 
        message: "Failed to search foods",
        error: error.message || 'Unknown error'
      });
    }
  });

  // Unified food calculation: { fdcId, grams } or { ingredients|query, serving }
  app.post('/api/foods/calculate', async (req, res) => {
    try {
      const {
        fdcId,
        grams,
        ingredients,
        ingredient,
        query,
        serving,
        measurement,
      } = req.body || {};

      const { usdaService } = await import('./services/usdaService');
      const portion = serving || measurement || (grams ? `${grams}g` : '1 serving');

      if (fdcId) {
        const food = await usdaService.getFoodDetails(Number(fdcId));
        const name = food?.description || query || ingredients || ingredient || 'food';
        const weight = Number(grams) > 0 ? Number(grams) : 100;
        const result = await usdaService.calculateIngredientCalories(name, `${weight}g`);
        return res.json({
          result,
          food: {
            fdcId: Number(fdcId),
            description: name,
            grams: weight,
          },
        });
      }

      const name = ingredients || ingredient || query;
      if (!name || typeof name !== 'string') {
        return res.status(400).json({
          error: 'Provide fdcId+grams or ingredients',
        });
      }

      const forwardedFor = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      const result = await usdaService.calculateIngredientCalories(name, portion, { clientKey: forwardedFor || req.ip || 'unknown' });
      res.json({ result });
    } catch (error: any) {
      console.error('Calculator API error:', error);
      res.status(500).json({ 
        error: 'Failed to calculate calories',
        message: error?.message || 'Unknown error occurred'
      });
    }
  });

  // Version check API
  app.get('/api/version/check', async (req, res) => {
    res.json({ version: APP_VERSION, build: APP_BUILD, required: false });
  });

  // USDA Bulk Download API endpoints
  app.post('/api/usda/bulk-download', isAuthenticated, requireAdmin, async (req, res) => {
    try {
      const { USDABulkDownloader } = await import('./services/usdaBulkDownloader');
      const usdaApiKey = process.env.USDA_API_KEY || 'DEMO_KEY';
      const downloader = new USDABulkDownloader(usdaApiKey);
      
      const progress = await downloader.downloadPopularFoods();
      
      res.json({
        success: true,
        message: 'Bulk download completed successfully',
        progress: progress,
        totalDownloaded: progress.downloadedFoods,
        errors: progress.errors
      });
    } catch (error) {
      console.error('Bulk download failed:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to start bulk download',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.get('/api/usda/cache-stats', isAuthenticated, requireAdmin, async (req, res) => {
    try {
      const { USDABulkDownloader } = await import('./services/usdaBulkDownloader');
      const usdaApiKey = process.env.USDA_API_KEY || 'DEMO_KEY';
      const downloader = new USDABulkDownloader(usdaApiKey);
      const stats = await downloader.getCacheStatistics();
      
      res.json({
        success: true,
        stats: stats
      });
    } catch (error) {
      console.error('Failed to get cache stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get cache statistics',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Fasting API endpoints
  registerFriendsRoutes(app);
  registerPackagedFoodRoutes(app);
  registerNutritionInsightsRoutes(app);
  registerPushRoutes(app);
  registerPlaceSuggestionRoutes(app);

  app.post('/api/fasting/start', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "User not found" });
    }

    try {
      const { planId, planName, startTime, targetDuration, status } = req.body;
      
      const fastingSession = await storage.createFastingSession({
        id: `fasting_${Date.now()}_${userId}`,
        userId,
        planId,
        planName,
        startTime: new Date(startTime),
        targetDuration,
        status: status || 'active'
      });

      res.json(fastingSession);
    } catch (error: any) {
      // Fasting session creation error handled by response
      res.status(500).json({ message: "Failed to start fasting session" });
    }
  });

  app.get('/api/fasting/history', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "User not found" });
    }

    try {
      const sessions = await storage.getUserFastingSessions(userId);
      res.json(sessions);
    } catch (error: any) {
      // Fasting history retrieval error handled by response
      res.status(500).json({ message: "Failed to retrieve fasting history" });
    }
  });

  app.put('/api/fasting/:id/complete', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    const sessionId = req.params.id;

    if (!userId) {
      return res.status(401).json({ message: "User not found" });
    }

    try {
      const session = await storage.getFastingSession(sessionId);
      if (!session || session.userId !== userId) {
        return res.status(404).json({ message: "Fasting session not found" });
      }
      // Retries and a second device ending the same fast must not move the recorded end.
      if (session.status !== 'active' && session.status !== 'paused') {
        return res.json(session);
      }

      // The client sends when the user tapped End so a slow or retried request can't add time.
      const requestedEnd = req.body?.endTime ? new Date(req.body.endTime) : null;
      const now = new Date();
      const startMs = new Date(session.startTime).getTime();
      const endedAt = requestedEnd && !Number.isNaN(requestedEnd.getTime())
        && requestedEnd.getTime() >= startMs && requestedEnd.getTime() <= now.getTime() + 60_000
        ? requestedEnd
        : now;

      const completedSession = await storage.completeFastingSession(sessionId, endedAt);
      res.json(completedSession);
    } catch (error: any) {
      // Fasting completion error handled by response
      res.status(500).json({ message: "Failed to complete fasting session" });
    }
  });

  app.put('/api/fasting/:id', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    const sessionId = req.params.id;

    if (!userId) {
      return res.status(401).json({ message: "User not found" });
    }

    try {
      const session = await storage.getFastingSession(sessionId);
      if (!session || session.userId !== userId) {
        return res.status(404).json({ message: "Fasting session not found" });
      }

      const parsed = fastingUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid fasting update", details: parsed.error.errors });
      }
      const updatedSession = await storage.updateFastingSession(sessionId, parsed.data);
      res.json(updatedSession);
    } catch (error: any) {
      // Fasting update error handled by response
      res.status(500).json({ message: "Failed to update fasting session" });
    }
  });

  app.get('/api/fasting/active', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "User not found" });
    }

    try {
      // A fast whose goal passed while no device was open ends at its goal, as the timer would have.
      const now = Date.now();
      const sessions = await storage.getUserFastingSessions(userId);
      const active = sessions.filter((session) => session.status === 'active');
      let running: (typeof active)[number] | null = null;
      for (const session of active) {
        const start = new Date(session.startTime).getTime();
        const goalAt = start + (Number(session.targetDuration) || 0);
        if (Number.isFinite(start) && Number(session.targetDuration) > 0 && goalAt <= now) {
          await storage.completeFastingSession(session.id, new Date(goalAt));
        } else if (!running || start > new Date(running.startTime).getTime()) {
          running = session;
        }
      }
      res.json(running);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to get active fasting session" });
    }
  });

  // GET endpoint for water intake history
  app.get('/api/water-history', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    const days = req.query.days ? parseInt(req.query.days as string) : 30;

    console.log('💧 Water history request:', { userId, days });

    if (!userId) {
      console.log('❌ Water history: User not found or unauthorized');
      return res.status(401).json({ message: "User not found or unauthorized" });
    }

    try {
      const waterHistory = await storage.getUserWaterIntakeHistory(userId, days);
      
      res.json({
        success: true,
        data: waterHistory,
        totalDays: days
      });
    } catch (error: any) {
      console.error('❌ Failed to fetch water history:', error.message, error.stack);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch water history',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  });

  // Daily stats API with fasting integration
  app.get('/api/users/:userId/daily-stats', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    const requestedUserId = req.params.userId;
    
    // Daily stats request
    
    if (!userId || userId !== requestedUserId) {
      // Daily stats: User not found or unauthorized
      return res.status(401).json({ message: "User not found or unauthorized" });
    }

    try {
      // The client's local calendar date; the server clock (UTC) is a day ahead on US evenings.
      const dateParam = req.query.date;
      const today = typeof dateParam === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
        ? new Date(`${dateParam}T12:00:00.000Z`)
        : new Date();

      const stats = await storage.getUserDailyStats(userId, today);
      // Daily stats retrieved successfully
      
      res.json(stats);
    } catch (error: any) {
      console.error('❌ Failed to get daily stats:', error.message, error.stack);
      // A real error, not zeros: zeros would overwrite the client's saved water count.
      res.status(500).json({ message: 'Failed to load daily stats' });
    }
  });

  // POST endpoint for updating daily stats (including water consumption)
  app.post('/api/daily-stats', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    const { waterGlasses, date } = req.body;
    const waterContainers = req.body.containers === undefined ? undefined : sanitizeWaterContainers(req.body.containers);
    
    console.log('💧 Water update request:', { userId, waterGlasses, date });
    
    if (!userId) {
      console.log('❌ Water update: User not found or unauthorized');
      return res.status(401).json({ message: "User not found or unauthorized" });
    }

    if (typeof waterGlasses !== 'number' || waterGlasses < 0 || waterGlasses > MAX_WATER_GLASSES) {
      return res.status(400).json({ message: `Invalid water glasses count. Must be between 0 and ${MAX_WATER_GLASSES}.` });
    }

    try {
      const targetDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? new Date(`${date}T12:00:00.000Z`)
        : (date ? new Date(date) : new Date());
      console.log('💧 Updating water glasses for user:', userId, 'date:', targetDate.toISOString(), 'glasses:', waterGlasses);
      
      const updatedStats = await storage.updateUserDailyStats(userId, targetDate, { waterGlasses, waterContainers });
      console.log('✅ Water consumption updated successfully:', updatedStats);
      
      res.json({
        success: true,
        waterGlasses: updatedStats.waterGlasses,
        message: 'Water consumption updated successfully'
      });
    } catch (error: any) {
      console.error('❌ Failed to update water consumption:', error.message, error.stack);
      res.status(500).json({ 
        success: false,
        message: 'Failed to update water consumption',
        error: error.message 
      });
    }
  });

  // User statistics endpoint for achievements component
  app.get('/api/user/statistics', isAuthenticated, async (req: any, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "User not found" });
    }

    try {
      // Get user achievements and calculate stats
      const achievements = await storage.getUserAchievements(userId);
      const unlockedAchievements = achievements.filter(a => a.earnedAt !== null);
      const totalPoints = unlockedAchievements.length * 10; // Basic points calculation
      
      // Get user meal tracking stats for streaks
      const today = new Date();
      const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
      const meals = await storage.getUserMeals(userId, thirtyDaysAgo, today);
      
      // Calculate streaks
      let currentStreak = 0;
      let longestStreak = 0;
      let tempStreak = 0;
      let lastDate: Date | null = null;
      
      // Sort meals by date
      const mealsByDate = meals.reduce((acc: any, meal: any) => {
        const dateKey = new Date(meal.createdAt).toDateString();
        if (!acc[dateKey]) acc[dateKey] = [];
        acc[dateKey].push(meal);
        return acc;
      }, {});
      
      const sortedDates = Object.keys(mealsByDate).sort((a, b) => 
        new Date(a).getTime() - new Date(b).getTime()
      );
      
      // Calculate streaks
      sortedDates.forEach((dateStr, index) => {
        const date = new Date(dateStr);
        
        if (!lastDate || (date.getTime() - lastDate.getTime()) === 86400000) {
          tempStreak++;
          if (tempStreak > longestStreak) {
            longestStreak = tempStreak;
          }
          
          // Check if this streak continues to today
          if (index === sortedDates.length - 1) {
            const todayStr = new Date().toDateString();
            if (dateStr === todayStr || 
                new Date(todayStr).getTime() - date.getTime() === 86400000) {
              currentStreak = tempStreak;
            }
          }
        } else {
          tempStreak = 1;
        }
        
        lastDate = date;
      });
      
      res.json({
        totalPoints,
        achievementsUnlocked: unlockedAchievements.length,
        currentStreak,
        longestStreak,
        totalMealsLogged: meals.length,
        level: Math.floor(totalPoints / 100) + 1
      });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to get user statistics" });
    }
  });

  // Subscription API routes
  app.get('/api/subscription/status', isAuthenticated, createAuthenticatedHandler(async (req, res) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const subscription = await storage.getUserSubscription(userId);
      
      if (!subscription) {
        res.json({
          isActive: false,
          tier: 'free',
          status: 'inactive'
        });
        return;
      }

      // Check if subscription is still active
      const now = new Date();
      const isExpired = subscription.expiresAt && subscription.expiresAt < now;
      
      res.json({
        isActive: !isExpired && subscription.status === 'active',
        tier: isExpired ? 'free' : subscription.tier,
        status: isExpired ? 'expired' : subscription.status,
        productId: subscription.productId,
        expiresAt: subscription.expiresAt,
        willRenew: subscription.willRenew
      });
    } catch (error) {
      console.error('❌ Failed to get subscription status:', error);
      res.status(500).json({ error: 'Failed to get subscription status' });
    }
  }));

  // Background startup tasks (non-blocking)
  void (async () => {
    try {
      console.log('🚀 Starting background initialization...');
      
      // Initialize Supabase Storage bucket (best effort)
      try {
        const { supabaseStorageService } = await import('./supabaseStorage');
        await supabaseStorageService.initializeBucket();
        console.log('✅ Supabase Storage bucket initialized');
      } catch (storageError) {
        console.warn('⚠️ Storage bucket initialization failed (non-critical):', storageError);
      }
      
      console.log('✅ Background initialization completed');
    } catch (error) {
      console.warn('⚠️ Background initialization failed:', error);
    }
  })();

  console.log('✅ Routes registered, returning server');
  return server;
}