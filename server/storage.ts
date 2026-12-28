import {
  users,
  foods,
  recipes,
  recipeIngredients,
  meals,
  mealFoods,
  waterIntake,
  achievements,
  fastingSessions,
  subscriptions,
  subscriptionTransactions,
  type User,
  type UpsertUser,
  type Food,
  type InsertFood,
  type Recipe,
  type InsertRecipe,
  type RecipeIngredient,
  type InsertRecipeIngredient,
  type Meal,
  type InsertMeal,
  type MealFood,
  type InsertMealFood,
  type WaterIntake,
  type InsertWaterIntake,
  type FastingSession,
  type InsertFastingSession,
  type Achievement,
  type InsertAchievement,
  type Subscription,
  type InsertSubscription,
  type SubscriptionTransaction,
  type InsertSubscriptionTransaction,
  type RecipeWithIngredients,
  type MealWithFoods,
} from "@shared/schema";
import { db, isDbReady, withRetry } from "./db";
import { eq, desc, and, gte, lte, lt, like, sql, inArray } from "drizzle-orm";
import { getDatabaseUrl } from "./env";
import {
  createMealViaSupabase,
  deleteMealViaSupabase,
  updateMealViaSupabase,
  deleteAllUserDataViaSupabase,
  getUserMealsViaSupabase,
  getUserViaSupabase,
  getUserWaterHistoryViaSupabase,
  getUserWaterIntakeViaSupabase,
  updateUserProfileViaSupabase,
  updateUserGoalsViaSupabase,
  upsertUserViaSupabase,
  upsertWaterIntakeViaSupabase,
  type WaterContainers,
  createFastingSessionViaSupabase,
  getUserFastingSessionsViaSupabase,
  getFastingSessionViaSupabase,
  getUserActiveFastingSessionViaSupabase,
  updateFastingSessionViaSupabase,
  completeFastingSessionViaSupabase,
  fastingOutcome,
  getUserAchievementsViaSupabase,
  createAchievementViaSupabase,
  getUserRecipesViaSupabase,
  getRecipeByIdViaSupabase,
  createRecipeViaSupabase,
  updateRecipeNutritionViaSupabase,
  deleteRecipeViaSupabase,
} from "./supabaseData";

/** Runs the Postgres query when the pool is usable, otherwise (or on failure) the Supabase REST version. */
async function dbOrSupabase<T>(viaDb: () => Promise<T>, viaSupabase: () => Promise<T>): Promise<T> {
  if (!getDatabaseUrl() || !isDbReady() || !db) {
    return viaSupabase();
  }
  try {
    return await viaDb();
  } catch (error) {
    console.warn('Database query failed, using Supabase admin:', (error as Error)?.message || error);
    return viaSupabase();
  }
}

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserGoals(userId: string, goals: Partial<Pick<User, 'dailyCalorieGoal' | 'dailyProteinGoal' | 'dailyCarbGoal' | 'dailyFatGoal' | 'dailyWaterGoal'>>): Promise<User>;
  updateUserProfile(userId: string, profileData: {
    firstName?: string;
    lastName?: string;
    personalInfo?: any;
    notificationSettings?: any;
    privacySettings?: any;
  }): Promise<User>;

  // Food operations
  searchFoods(query: string, limit?: number): Promise<Food[]>;
  getFoodById(id: number): Promise<Food | undefined>;
  createFood(food: InsertFood): Promise<Food>;
  getPopularFoods(limit?: number): Promise<Food[]>;

  // Recipe operations
  getUserRecipes(userId: string): Promise<Recipe[]>;
  getRecipeById(id: number): Promise<RecipeWithIngredients | undefined>;
  createRecipe(recipe: InsertRecipe): Promise<Recipe>;
  updateRecipe(id: number, recipe: Partial<InsertRecipe>): Promise<Recipe>;
  deleteRecipe(id: number): Promise<void>;
  addRecipeIngredient(ingredient: InsertRecipeIngredient): Promise<RecipeIngredient>;
  removeRecipeIngredient(recipeId: number, foodId: number): Promise<void>;
  updateRecipeNutrition(recipeId: number, nutrition: {
    totalCalories: string;
    totalProtein: string;
    totalCarbs: string;
    totalFat: string;
    totalFiber: string;
    totalSugar: string;
    totalSodium: string;
  }): Promise<Recipe>;

  // Meal operations
  getUserMeals(userId: string, startDate?: Date, endDate?: Date): Promise<MealWithFoods[]>;
  getMealById(id: number): Promise<MealWithFoods | undefined>;
  createMeal(meal: InsertMeal): Promise<Meal>;
  updateMeal(id: number, userId: string, changes: Partial<InsertMeal>): Promise<Meal | undefined>;
  deleteMeal(id: number, userId?: string): Promise<void>;
  addMealFood(mealFood: InsertMealFood): Promise<MealFood>;
  removeMealFood(mealId: number, foodId?: number, recipeId?: number): Promise<void>;

  // Water intake operations
  getUserWaterIntake(userId: string, date: Date): Promise<WaterIntake | undefined>;
  getUserWaterIntakeHistory(userId: string, days?: number): Promise<WaterIntake[]>;
  upsertWaterIntake(waterIntake: InsertWaterIntake): Promise<WaterIntake>;

  // Achievement operations
  getUserAchievements(userId: string): Promise<Achievement[]>;
  createAchievement(achievement: InsertAchievement): Promise<Achievement>;
  checkAndCreateAchievements(userId: string): Promise<Achievement[]>;

  // Analytics
  getUserDailyStats(userId: string, date: Date): Promise<{
    totalCalories: number;
    totalProtein: number;
    totalCarbs: number;
    totalFat: number;
    totalSugar: number;
    totalFiber: number;
    waterGlasses: number;
    waterContainers?: WaterContainers | null;
    fastingStatus?: {
      isActive: boolean;
      timeRemaining?: number;
      planName?: string;
    };
  }>;
  
  // Fasting sessions
  createFastingSession(session: InsertFastingSession): Promise<FastingSession>;
  getUserFastingSessions(userId: string): Promise<FastingSession[]>;
  getFastingSession(id: string): Promise<FastingSession | null>;
  updateFastingSession(id: string, updates: Partial<FastingSession>): Promise<FastingSession>;
  completeFastingSession(id: string, endedAt?: Date): Promise<FastingSession>;
  getUserActiveFastingSession(userId: string): Promise<FastingSession | null>;
  getAllUsers(): Promise<User[]>;
  
  // Subscription operations
  getUserSubscription(userId: string): Promise<Subscription | undefined>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(userId: string, updates: Partial<InsertSubscription>): Promise<Subscription>;
  createSubscriptionTransaction(transaction: InsertSubscriptionTransaction): Promise<SubscriptionTransaction>;
  
  // Data management
  deleteAllUserData(userId: string): Promise<{counts: Record<string, number>}>;
  getSubscriptionByRevenueCatUserId(revenueCatUserId: string): Promise<Subscription | undefined>;
  updateSubscriptionFromWebhook(webhookData: any): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getAllUsers(): Promise<User[]> {
    try {
      const allUsers = await db.select().from(users);
      return allUsers;
    } catch (error) {
      // Failed to get all users
      return [];
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    if (!getDatabaseUrl() || !isDbReady()) {
      try {
        return (await getUserViaSupabase(id)) as User | undefined;
      } catch {
        return undefined;
      }
    }

    try {
      const [user] = await db.select().from(users).where(eq(users.id, id));
      return user;
    } catch (error: any) {
      // Handle missing column gracefully
      if (error.message?.includes('profile_icon') && error.code === '42703') {
        try {
          // Add the missing column
          await db.execute(sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_icon INTEGER DEFAULT 1`);
          
          // Retry the query
          const [user] = await db.select().from(users).where(eq(users.id, id));
          return user;
        } catch (alterError) {
          // Return user without profile_icon for now  
          const result = await db.execute(sql`SELECT id, email, email_verified, first_name, last_name, profile_image_url, personal_info, privacy_settings, notification_settings, display_settings, created_at, updated_at, daily_calorie_goal, daily_protein_goal, daily_carb_goal, daily_fat_goal, daily_water_goal FROM users WHERE id = ${id}`);
          return result.rows?.[0] as any;
        }
      }
      try {
        return await getUserViaSupabase(id) as any;
      } catch {
        throw error;
      }
    }
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    if (!userData.id) {
      throw new Error('upsertUser requires the Supabase auth user id');
    }
    const withId = { ...userData, id: userData.id };
    if (!getDatabaseUrl() || !isDbReady()) {
      return (await upsertUserViaSupabase(withId)) as User;
    }
    try {
      return await this.upsertUserInDatabase(withId);
    } catch (error) {
      console.warn('Database upsertUser failed, using Supabase admin:', error);
      return (await upsertUserViaSupabase(withId)) as User;
    }
  }

  private async upsertUserInDatabase(userData: UpsertUser & { id: string }): Promise<User> {
    // Storage: upsertUser called with user data
    
    // First check if user exists by email
    if (userData.email) {
      const existingUserByEmail = await db
        .select()
        .from(users)
        .where(eq(users.email, userData.email))
        .limit(1);
      
      // Storage: Email check completed
      
      if (existingUserByEmail.length > 0) {
        const existing = existingUserByEmail[0];
        if (userData.id && existing.id !== userData.id) {
          console.warn(
            'Profile row email matches but id differs from Supabase auth — syncing via Supabase REST for auth id:',
            userData.email
          );
          return (await upsertUserViaSupabase({
            id: userData.id,
            email: userData.email,
            firstName: userData.firstName,
            lastName: userData.lastName,
            emailVerified: userData.emailVerified,
            profileIcon: userData.profileIcon,
          })) as User;
        }

        try {
          const [updatedUser] = await db
            .update(users)
            .set({
              firstName: existing.firstName || userData.firstName,
              lastName: existing.lastName || userData.lastName,
              emailVerified: userData.emailVerified ?? true,
              updatedAt: new Date(),
            })
            .where(eq(users.email, userData.email))
            .returning();

          return updatedUser;
        } catch (updateError) {
          // Storage: Failed to update user by email
          throw updateError;
        }
      }
    }
    
    // Check if user exists by ID  
    const existingUserById = await db
      .select()
      .from(users)
      .where(sql`id = ${userData.id}`)
      .limit(1);
    
    if (existingUserById.length > 0) {
      // User exists by ID - just update non-ID fields
      // Storage: Updating existing user by ID
      
      try {
        const [updatedUser] = await db
          .update(users)
          .set({
            email: userData.email,
            firstName: existingUserById[0].firstName || userData.firstName,
            lastName: existingUserById[0].lastName || userData.lastName,
            emailVerified: true,
            updatedAt: new Date(),
          })
          .where(sql`id = ${userData.id}`)
          .returning();
        
        // Storage: User updated by ID successfully
        
        return updatedUser;
      } catch (updateError) {
        // Storage: Failed to update user by ID
        throw updateError;
      }
    }
    
    // User doesn't exist - create new user
    const userDataWithIcon = {
      ...userData,
      profileIcon: userData.profileIcon || Math.floor(Math.random() * 2) + 1, // Random avatar: 1=male, 2=female
      emailVerified: true, // They've signed in, so mark as verified
    };
    
    // Storage: Creating new user with data
    
    try {
      const [newUser] = await db
        .insert(users)
        .values(userDataWithIcon)
        .returning();
      
      // Storage: User created successfully
      
      return newUser;
    } catch (insertError) {
      return await upsertUserViaSupabase(userDataWithIcon) as any;
    }
  }

  async updateUserGoals(userId: string, goals: Partial<Pick<User, 'dailyCalorieGoal' | 'dailyProteinGoal' | 'dailyCarbGoal' | 'dailyFatGoal' | 'dailyWaterGoal'>>): Promise<User> {
    const cleanGoals = Object.fromEntries(
      Object.entries(goals).filter(([, value]) => value !== undefined && value !== null)
    ) as { [K in keyof typeof goals]: number };

    if (!getDatabaseUrl() || !isDbReady()) {
      return (await updateUserGoalsViaSupabase(userId, cleanGoals)) as unknown as User;
    }

    try {
      const [user] = await db
        .update(users)
        .set({ ...cleanGoals, updatedAt: new Date() })
        .where(eq(users.id, userId))
        .returning();
      if (user) return user;
    } catch (error) {
      console.warn('Database updateUserGoals failed, using Supabase admin:', error);
    }
    return (await updateUserGoalsViaSupabase(userId, cleanGoals)) as unknown as User;
  }

  private async updateUserProfileInDatabase(userId: string, profileData: {
    firstName?: string;
    lastName?: string;
    personalInfo?: any;
    notificationSettings?: any;
    privacySettings?: any;
    profileIcon?: number;
  }): Promise<User> {
    console.log('👤 Storage: updateUserProfile called:', {
      userId: userId.substring(0, 8) + '...',
      profileFields: Object.keys(profileData),
      firstName: profileData.firstName || '(empty)',
      lastName: profileData.lastName || '(empty)',
      profileIcon: profileData.profileIcon || 'not provided',
      hasPersonalInfo: !!profileData.personalInfo,
      personalInfoKeys: profileData.personalInfo ? Object.keys(profileData.personalInfo) : 'none'
    });
    
    // First check if user exists (with retry)
    const existingUser = await withRetry(async () => {
      return await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
    });
    
    console.log('👤 Storage: User existence check:', {
      userExists: existingUser.length > 0,
      existingUserData: existingUser.length > 0 ? {
        id: existingUser[0].id.substring(0, 8) + '...',
        email: existingUser[0].email,
        firstName: existingUser[0].firstName || '(empty)',
        lastName: existingUser[0].lastName || '(empty)'
      } : 'no user found'
    });
    
    if (existingUser.length === 0) {
      console.log('⚠️ Storage: User not found for update, creating user record first');
      
      // Auto-create user record if it doesn't exist (happens when user signs in before sync)
      try {
        const [newUser] = await withRetry(async () => {
          return await db
            .insert(users)
            .values({
              id: userId,
              email: '', // Will be populated from auth system
              firstName: profileData.firstName || '',
              lastName: profileData.lastName || '',
              profileIcon: profileData.profileIcon || 1,
              emailVerified: true,
            })
            .returning();
        });
        
        console.log('✅ Storage: Auto-created user record for profile update');
      } catch (createError) {
        console.log('❌ Storage: Failed to auto-create user:', createError);
        throw new Error(`User not found and could not create: ${userId}`);
      }
    }
    
    const [user] = await withRetry(async () => {
      return await db
        .update(users)
        .set({
          ...profileData,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning();
    });
      
    console.log('👤 Storage: updateUserProfile result:', {
      hasUser: !!user,
      userId: user?.id?.substring(0, 8) + '...' || 'none',
      firstName: user?.firstName || '(empty)',
      lastName: user?.lastName || '(empty)',
      profileIcon: user?.profileIcon || 'none',
      hasPersonalInfo: !!user?.personalInfo
    });
    
    return user;
  }

  async updateUserProfile(userId: string, profileData: {
    firstName?: string;
    lastName?: string;
    personalInfo?: any;
    notificationSettings?: any;
    privacySettings?: any;
    profileIcon?: number;
  }): Promise<User> {
    if (!getDatabaseUrl() || !isDbReady()) {
      return (await updateUserProfileViaSupabase(userId, profileData)) as unknown as User;
    }
    try {
      return await this.updateUserProfileInDatabase(userId, profileData);
    } catch (error) {
      console.warn('Database updateUserProfile failed, using Supabase admin:', error);
      return (await updateUserProfileViaSupabase(userId, profileData)) as unknown as User;
    }
  }

  // Food operations
  async searchFoods(query: string, limit = 20): Promise<Food[]> {
    return await db
      .select()
      .from(foods)
      .where(like(foods.name, `%${query}%`))
      .orderBy(desc(foods.verified), foods.name)
      .limit(limit);
  }

  async getFoodById(id: number): Promise<Food | undefined> {
    const [food] = await db.select().from(foods).where(eq(foods.id, id));
    return food;
  }

  async createFood(food: InsertFood): Promise<Food> {
    const [newFood] = await db.insert(foods).values(food).returning();
    return newFood;
  }

  async getPopularFoods(limit = 10): Promise<Food[]> {
    if (!getDatabaseUrl() || !db) {
      return [];
    }
    try {
      return await db
        .select()
        .from(foods)
        .where(eq(foods.verified, true))
        .orderBy(foods.name)
        .limit(limit);
    } catch {
      return [];
    }
  }

  // Recipe operations
  async getUserRecipes(userId: string): Promise<Recipe[]> {
    return dbOrSupabase(
      () => db
        .select()
        .from(recipes)
        .where(eq(recipes.userId, userId))
        .orderBy(desc(recipes.createdAt)),
      () => getUserRecipesViaSupabase(userId) as Promise<Recipe[]>,
    );
  }

  async getRecipeById(id: number): Promise<RecipeWithIngredients | undefined> {
    return dbOrSupabase(
      () => this.getRecipeByIdFromDatabase(id),
      () => getRecipeByIdViaSupabase(id) as Promise<RecipeWithIngredients | undefined>,
    );
  }

  private async getRecipeByIdFromDatabase(id: number): Promise<RecipeWithIngredients | undefined> {
    const recipe = await db
      .select()
      .from(recipes)
      .where(eq(recipes.id, id));

    if (!recipe[0]) return undefined;

    const ingredients = await db
      .select({
        id: recipeIngredients.id,
        recipeId: recipeIngredients.recipeId,
        foodId: recipeIngredients.foodId,
        quantity: recipeIngredients.quantity,
        unit: recipeIngredients.unit,
        order: recipeIngredients.order,
        food: foods,
      })
      .from(recipeIngredients)
      .innerJoin(foods, eq(recipeIngredients.foodId, foods.id))
      .where(eq(recipeIngredients.recipeId, id))
      .orderBy(recipeIngredients.order);

    return {
      ...recipe[0],
      ingredients,
    };
  }

  async createRecipe(recipe: InsertRecipe): Promise<Recipe> {
    return dbOrSupabase(
      async () => (await db.insert(recipes).values(recipe).returning())[0],
      () => createRecipeViaSupabase(recipe) as Promise<Recipe>,
    );
  }

  async updateRecipe(id: number, recipe: Partial<InsertRecipe>): Promise<Recipe> {
    const [updatedRecipe] = await db
      .update(recipes)
      .set({ ...recipe, updatedAt: new Date() })
      .where(eq(recipes.id, id))
      .returning();
    return updatedRecipe;
  }

  async deleteRecipe(id: number): Promise<void> {
    await dbOrSupabase(
      async () => { await db.delete(recipes).where(eq(recipes.id, id)); },
      () => deleteRecipeViaSupabase(id),
    );
  }

  async addRecipeIngredient(ingredient: InsertRecipeIngredient): Promise<RecipeIngredient> {
    const [newIngredient] = await db
      .insert(recipeIngredients)
      .values(ingredient)
      .returning();
    return newIngredient;
  }

  async removeRecipeIngredient(recipeId: number, foodId: number): Promise<void> {
    await db
      .delete(recipeIngredients)
      .where(
        and(
          eq(recipeIngredients.recipeId, recipeId),
          eq(recipeIngredients.foodId, foodId)
        )
      );
  }

  async updateRecipeNutrition(recipeId: number, nutrition: {
    totalCalories: string;
    totalProtein: string;
    totalCarbs: string;
    totalFat: string;
    totalFiber: string;
    totalSugar: string;
    totalSodium: string;
  }): Promise<Recipe> {
    return dbOrSupabase(
      async () => (await db
        .update(recipes)
        .set({ ...nutrition, updatedAt: new Date() })
        .where(eq(recipes.id, recipeId))
        .returning())[0],
      () => updateRecipeNutritionViaSupabase(recipeId, nutrition) as Promise<Recipe>,
    );
  }

  // Meal operations
  async getUserMeals(userId: string, startDate?: Date, endDate?: Date): Promise<MealWithFoods[]> {
    let whereClause = eq(meals.userId, userId);

    if (startDate && endDate) {
      whereClause = and(
        eq(meals.userId, userId),
        gte(meals.date, startDate),
        lte(meals.date, endDate)
      )!;
    }

    let userMeals;
    try {
      userMeals = await db
        .select()
        .from(meals)
        .where(whereClause)
        .orderBy(desc(meals.date));
    } catch (error) {
      return await getUserMealsViaSupabase(userId, startDate, endDate) as any;
    }

    const mealsWithFoods = await Promise.all(
      userMeals.map(async (meal) => {
        const mealFoodItems = await db
          .select({
            id: mealFoods.id,
            mealId: mealFoods.mealId,
            foodId: mealFoods.foodId,
            recipeId: mealFoods.recipeId,
            quantity: mealFoods.quantity,
            unit: mealFoods.unit,
            calories: mealFoods.calories,
            protein: mealFoods.protein,
            carbs: mealFoods.carbs,
            fat: mealFoods.fat,
            food: foods,
            recipe: recipes,
          })
          .from(mealFoods)
          .leftJoin(foods, eq(mealFoods.foodId, foods.id))
          .leftJoin(recipes, eq(mealFoods.recipeId, recipes.id))
          .where(eq(mealFoods.mealId, meal.id));

        return {
          ...meal,
          foods: mealFoodItems.map(item => ({
            ...item,
            food: item.food || undefined,
            recipe: item.recipe || undefined,
          })),
        };
      })
    );

    return mealsWithFoods;
  }

  async getMealById(id: number): Promise<MealWithFoods | undefined> {
    const [meal] = await db.select().from(meals).where(eq(meals.id, id));
    if (!meal) return undefined;

    const mealFoodItems = await db
      .select({
        id: mealFoods.id,
        mealId: mealFoods.mealId,
        foodId: mealFoods.foodId,
        recipeId: mealFoods.recipeId,
        quantity: mealFoods.quantity,
        unit: mealFoods.unit,
        calories: mealFoods.calories,
        protein: mealFoods.protein,
        carbs: mealFoods.carbs,
        fat: mealFoods.fat,
        food: foods,
        recipe: recipes,
      })
      .from(mealFoods)
      .leftJoin(foods, eq(mealFoods.foodId, foods.id))
      .leftJoin(recipes, eq(mealFoods.recipeId, recipes.id))
      .where(eq(mealFoods.mealId, id));

    return {
      ...meal,
      foods: mealFoodItems.map(item => ({
        ...item,
        food: item.food || undefined,
        recipe: item.recipe || undefined,
      })),
    };
  }

  async createMeal(meal: InsertMeal): Promise<Meal> {
    try {
      const [newMeal] = await db.insert(meals).values(meal).returning();
      return newMeal;
    } catch (error) {
      return await createMealViaSupabase(meal) as any;
    }
  }

  /** Resolves to undefined when the meal doesn't exist or belongs to someone else. */
  async updateMeal(id: number, userId: string, changes: Partial<InsertMeal>): Promise<Meal | undefined> {
    try {
      const [updatedMeal] = await db
        .update(meals)
        .set(changes)
        .where(and(eq(meals.id, id), eq(meals.userId, userId)))
        .returning();
      return updatedMeal;
    } catch (error) {
      return await updateMealViaSupabase(id, userId, changes) as any;
    }
  }

  async deleteMeal(id: number, userId?: string): Promise<void> {
    try {
      if (userId) {
        // Verify meal belongs to user before deleting (security fix)
        await db.delete(meals).where(and(eq(meals.id, id), eq(meals.userId, userId)));
      } else {
        // Fallback for backward compatibility (admin operations)
        await db.delete(meals).where(eq(meals.id, id));
      }
    } catch (error) {
      await deleteMealViaSupabase(id, userId);
    }
  }

  async addMealFood(mealFood: InsertMealFood): Promise<MealFood> {
    const [newMealFood] = await db.insert(mealFoods).values(mealFood).returning();
    return newMealFood;
  }

  async removeMealFood(mealId: number, foodId?: number, recipeId?: number): Promise<void> {
    const conditions = [eq(mealFoods.mealId, mealId)];
    
    if (foodId) {
      conditions.push(eq(mealFoods.foodId, foodId));
    }
    
    if (recipeId) {
      conditions.push(eq(mealFoods.recipeId, recipeId));
    }

    await db.delete(mealFoods).where(and(...conditions));
  }

  // Water intake operations
  async getUserWaterIntake(userId: string, date: Date): Promise<WaterIntake | undefined> {
    const fetchFromDb = async () => {
      // Client dates arrive as noon UTC. Match that UTC day, plus a margin so rows
      // saved at a server-local midnight are still found.
      const utcStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
      const from = new Date(utcStart.getTime() - 14 * 60 * 60 * 1000);
      const to = new Date(utcStart.getTime() + 24 * 60 * 60 * 1000);

      const rows = await db
        .select()
        .from(waterIntake)
        .where(
          and(
            eq(waterIntake.userId, userId),
            gte(waterIntake.date, from),
            lt(waterIntake.date, to)
          )
        );

      return rows.sort((a, b) => {
        const aTime = new Date(a.createdAt || a.date).getTime();
        const bTime = new Date(b.createdAt || b.date).getTime();
        return bTime - aTime;
      })[0];
    };

    if (!getDatabaseUrl()) {
      return await getUserWaterIntakeViaSupabase(userId, date) as any;
    }

    try {
      return await fetchFromDb();
    } catch {
      return await getUserWaterIntakeViaSupabase(userId, date) as any;
    }
  }

  async getUserWaterIntakeHistory(userId: string, days: number = 30): Promise<WaterIntake[]> {
    const fetchFromDb = async () => {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - days);

      return await db
        .select()
        .from(waterIntake)
        .where(
          and(
            eq(waterIntake.userId, userId),
            gte(waterIntake.date, startDate),
            lte(waterIntake.date, endDate)
          )
        )
        .orderBy(desc(waterIntake.date));
    };

    if (!getDatabaseUrl()) {
      return await getUserWaterHistoryViaSupabase(userId, days) as any;
    }

    try {
      return await fetchFromDb();
    } catch {
      return await getUserWaterHistoryViaSupabase(userId, days) as any;
    }
  }

  async upsertWaterIntake(intake: InsertWaterIntake): Promise<WaterIntake> {
    if (!getDatabaseUrl()) {
      return await upsertWaterIntakeViaSupabase(intake.userId, intake.date, intake.glasses ?? 0) as any;
    }

    try {
      const existing = await this.getUserWaterIntake(intake.userId, intake.date);

      if (existing) {
        const [updated] = await db
          .update(waterIntake)
          .set({ glasses: intake.glasses })
          .where(eq(waterIntake.id, existing.id))
          .returning();
        return updated;
      } else {
        const [newIntake] = await db.insert(waterIntake).values(intake).returning();
        return newIntake;
      }
    } catch {
      return await upsertWaterIntakeViaSupabase(intake.userId, intake.date, intake.glasses ?? 0) as any;
    }
  }

  // Achievement operations
  async getUserAchievements(userId: string): Promise<Achievement[]> {
    return dbOrSupabase(
      () => db
        .select()
        .from(achievements)
        .where(eq(achievements.userId, userId))
        .orderBy(desc(achievements.earnedAt)),
      () => getUserAchievementsViaSupabase(userId) as Promise<Achievement[]>,
    );
  }

  async createAchievement(achievement: InsertAchievement): Promise<Achievement> {
    return dbOrSupabase(
      async () => (await db.insert(achievements).values(achievement).returning())[0],
      () => createAchievementViaSupabase(achievement) as Promise<Achievement>,
    );
  }

  async checkAndCreateAchievements(userId: string): Promise<Achievement[]> {
    const newAchievements: Achievement[] = [];
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    // Get user's daily stats
    const dailyStats = await this.getUserDailyStats(userId, today);
    const user = await this.getUser(userId);
    
    if (!user) return newAchievements;

    // Get existing achievements to avoid duplicates
    const existingAchievements = await this.getUserAchievements(userId);
    const achievementTypes = existingAchievements.map(a => a.achievementType);



    const todayMeals = await this.getUserMeals(
      userId,
      startOfToday,
      new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000),
    );
    const allMeals = await this.getUserMeals(userId);

    // First meal ever
    if (!achievementTypes.includes('first_meal_logged') && allMeals.length >= 1) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'first_meal_logged',
        title: 'First Meal',
        description: 'Log your first meal to start your nutrition journey',
        iconName: 'utensils',
        colorClass: 'bg-green-500/20 border-green-500/30'
      });
      newAchievements.push(achievement);
    }

    // Check First Day Achievement
    if (!achievementTypes.includes('first_day_complete') && dailyStats.totalCalories >= 500) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'first_day_complete',
        title: 'First Day Complete',
        description: 'Successfully logged your first day of nutrition tracking',
        iconName: 'target',
        colorClass: 'bg-green-500/20 border-green-500/30'
      });
      newAchievements.push(achievement);
    }

    // Check Calorie Goal Achievement
    const calorieGoalMin = (user.dailyCalorieGoal || 2000) * 0.9;
    const calorieGoalMax = (user.dailyCalorieGoal || 2000) * 1.1;
    const calorieGoalMet = dailyStats.totalCalories >= calorieGoalMin && dailyStats.totalCalories <= calorieGoalMax;
    
    if (!achievementTypes.includes('calorie_goal_met') && calorieGoalMet) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'calorie_goal_met',
        title: 'Calorie Goal Achieved',
        description: 'Hit your daily calorie target within 10%',
        iconName: 'flame',
        colorClass: 'bg-orange-500/20 border-orange-500/30'
      });
      newAchievements.push(achievement);
    }

    // Check Protein Goal Achievement
    const proteinGoalTarget = (user.dailyProteinGoal || 150) * 0.9;
    const proteinGoalMet = dailyStats.totalProtein >= proteinGoalTarget;
    
    if (!achievementTypes.includes('protein_goal_met') && proteinGoalMet) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'protein_goal_met',
        title: 'Protein Champion',
        description: 'Met your daily protein goal',
        iconName: 'zap',
        colorClass: 'bg-purple-500/20 border-purple-500/30'
      });
      newAchievements.push(achievement);
    }

    // Water goal
    const waterGoal = user.dailyWaterGoal || 8;
    if (!achievementTypes.includes('water_goal_met') && (dailyStats.waterGlasses || 0) >= waterGoal) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'water_goal_met',
        title: 'Hydration Hero',
        description: 'Complete your daily water intake goal',
        iconName: 'droplets',
        colorClass: 'bg-sky-500/20 border-sky-500/30'
      });
      newAchievements.push(achievement);
    }

    // Check Three Meals Achievement
    if (!achievementTypes.includes('three_meals_logged') && todayMeals.length >= 3) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'three_meals_logged',
        title: 'Meal Tracker',
        description: 'Logged 3 or more meals in a day',
        iconName: 'utensils',
        colorClass: 'bg-blue-500/20 border-blue-500/30'
      });
      newAchievements.push(achievement);
    }

    // Meal century
    if (!achievementTypes.includes('hundred_meals') && allMeals.length >= 100) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'hundred_meals',
        title: 'Meal Century',
        description: 'Log 100 total meals',
        iconName: 'trophy',
        colorClass: 'bg-yellow-500/20 border-yellow-500/30'
      });
      newAchievements.push(achievement);
    }

    // Check Weekly Streak (simplified - check if user has meals for 5 of last 7 days)
    const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekMeals = await this.getUserMeals(userId, sevenDaysAgo, today);

    const daysWithMeals = new Set(
      weekMeals.map(meal => new Date(meal.date).toISOString().split('T')[0])
    ).size;

    if (!achievementTypes.includes('five_day_streak') && daysWithMeals >= 5) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'five_day_streak',
        title: '5 Day Streak',
        description: 'Tracked nutrition for 5 days this week',
        iconName: 'calendar',
        colorClass: 'bg-yellow-500/20 border-yellow-500/30'
      });
      newAchievements.push(achievement);
    }

    // Week warrior — 7 distinct days with meals (all-time)
    const allMealDays = new Set(
      allMeals.map(meal => new Date(meal.date).toISOString().split('T')[0])
    ).size;
    if (!achievementTypes.includes('weekly_consistency') && allMealDays >= 7) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'weekly_consistency',
        title: 'Week Warrior',
        description: 'Log meals on 7 different days',
        iconName: 'crown',
        colorClass: 'bg-yellow-500/20 border-yellow-500/30'
      });
      newAchievements.push(achievement);
    }

    // Calorie counter — 50k total calories tracked
    const totalCaloriesTracked = allMeals.reduce(
      (sum, meal) => sum + (Number(meal.totalCalories) || 0),
      0,
    );
    if (!achievementTypes.includes('thousand_calories_tracked') && totalCaloriesTracked >= 50000) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'thousand_calories_tracked',
        title: 'Calorie Counter',
        description: 'Track 50,000 total calories',
        iconName: 'activity',
        colorClass: 'bg-orange-500/20 border-orange-500/30'
      });
      newAchievements.push(achievement);
    }

    // Check Fasting Achievements
    const userFastingSessions = await this.getUserFastingSessions(userId);

    const completedFasts = userFastingSessions.filter(session => session.status === 'completed').length;

    // First Fast Achievement
    if (!achievementTypes.includes('first_fast_completed') && completedFasts >= 1) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'first_fast_completed',
        title: 'Fasting Beginner',
        description: 'Completed your first intermittent fast',
        iconName: 'clock',
        colorClass: 'bg-blue-500/20 border-blue-500/30'
      });
      newAchievements.push(achievement);
    }

    // 5 Fasts Achievement
    if (!achievementTypes.includes('five_fasts_completed') && completedFasts >= 5) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'five_fasts_completed',
        title: 'Fasting Streak',
        description: 'Completed 5 intermittent fasting sessions',
        iconName: 'flame',
        colorClass: 'bg-orange-500/20 border-orange-500/30'
      });
      newAchievements.push(achievement);
    }

    // 20 Fasts Achievement
    if (!achievementTypes.includes('twenty_fasts_completed') && completedFasts >= 20) {
      const achievement = await this.createAchievement({
        userId,
        achievementType: 'twenty_fasts_completed',
        title: 'Fasting Master',
        description: 'Completed 20 intermittent fasting sessions',
        iconName: 'trophy',
        colorClass: 'bg-purple-500/20 border-purple-500/30'
      });
      newAchievements.push(achievement);
    }

    return newAchievements;
  }

  // Analytics
  async getUserDailyStats(userId: string, date: Date): Promise<{
    totalCalories: number;
    totalProtein: number;
    totalCarbs: number;
    totalFat: number;
    totalSugar: number;
    totalFiber: number;
    waterGlasses: number;
    waterContainers?: WaterContainers | null;
    fastingStatus?: {
      isActive: boolean;
      timeRemaining?: number;
      planName?: string;
    };
  }> {
    try {
      // Callers pass the client's YYYY-MM-DD as noon UTC (see /api/users/:id/daily-stats).
      // Meals are stored the same way. UTC day bounds keep that calendar day stable
      // regardless of the server's local timezone. Do not use getFullYear/getMonth/getDate
      // here — those follow the server TZ and shift US evening / APAC morning days.
      const startOfDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
      const endOfDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1));

      // Get meals for the day
      const fetchMealsFromDb = () => db
        .select()
        .from(meals)
        .where(
          and(
            eq(meals.userId, userId),
            gte(meals.date, startOfDay),
            lte(meals.date, endOfDay)
          )
        );
      let dayMeals: Array<{ totalCalories: unknown; totalProtein: unknown; totalCarbs: unknown; totalFat: unknown; totalSugar?: unknown; totalFiber?: unknown }>;
      if (!getDatabaseUrl() || !isDbReady()) {
        dayMeals = await getUserMealsViaSupabase(userId, startOfDay, endOfDay);
      } else {
        try {
          dayMeals = await fetchMealsFromDb();
        } catch {
          dayMeals = await getUserMealsViaSupabase(userId, startOfDay, endOfDay);
        }
      }

      // Sum nutrition from meals (support both total* and short field names).
      const totals = dayMeals.reduce<{ totalCalories: number; totalProtein: number; totalCarbs: number; totalFat: number; totalSugar: number; totalFiber: number }>((acc, meal) => {
        const row = meal as {
          totalCalories?: unknown; calories?: unknown;
          totalProtein?: unknown; protein?: unknown;
          totalCarbs?: unknown; carbs?: unknown;
          totalFat?: unknown; fat?: unknown;
          totalSugar?: unknown; sugar?: unknown;
          totalFiber?: unknown; fiber?: unknown;
        };
        return {
          totalCalories: acc.totalCalories + (Number(row.totalCalories) || Number(row.calories) || 0),
          totalProtein: acc.totalProtein + (Number(row.totalProtein) || Number(row.protein) || 0),
          totalCarbs: acc.totalCarbs + (Number(row.totalCarbs) || Number(row.carbs) || 0),
          totalFat: acc.totalFat + (Number(row.totalFat) || Number(row.fat) || 0),
          totalSugar: acc.totalSugar + (Number(row.totalSugar) || Number(row.sugar) || 0),
          totalFiber: acc.totalFiber + (Number(row.totalFiber) || Number(row.fiber) || 0),
        };
      }, {
        totalCalories: 0,
        totalProtein: 0,
        totalCarbs: 0,
        totalFat: 0,
        totalSugar: 0,
        totalFiber: 0,
      });

      // Get water intake
      const water = await this.getUserWaterIntake(userId, date);

      // Fasting status is optional; a failure here must not zero out meals and water.
      const activeFasting = await this.getUserActiveFastingSession(userId).catch(() => null);
      let fastingStatus = undefined;
      
      if (activeFasting) {
        const now = new Date().getTime();
        const startTime = new Date(activeFasting.startTime).getTime();
        const elapsed = now - startTime;
        const remaining = Math.max(0, activeFasting.targetDuration - elapsed);
        
        fastingStatus = {
          isActive: activeFasting.status === 'active' && remaining > 0,
          timeRemaining: remaining,
          planName: activeFasting.planName
        };
      }

      const result = {
        ...totals,
        waterGlasses: water?.glasses || 0,
        waterContainers: (water as { containers?: WaterContainers | null } | undefined)?.containers ?? null,
        fastingStatus
      };
      
      return result;
    } catch (error) {
      console.error('❌ Error in getUserDailyStats:', error);
      throw error;
    }
  }

  // Fasting session operations
  async createFastingSession(session: InsertFastingSession): Promise<FastingSession> {
    try {
      const [newSession] = await db.insert(fastingSessions).values(session).returning();
      return newSession;
    } catch (error) {
      return await createFastingSessionViaSupabase(session) as any;
    }
  }

  async getUserFastingSessions(userId: string): Promise<FastingSession[]> {
    try {
      return await db
        .select()
        .from(fastingSessions)
        .where(eq(fastingSessions.userId, userId))
        .orderBy(desc(fastingSessions.createdAt));
    } catch (error) {
      return await getUserFastingSessionsViaSupabase(userId) as any;
    }
  }

  async getFastingSession(id: string): Promise<FastingSession | null> {
    try {
      const [session] = await db
        .select()
        .from(fastingSessions)
        .where(eq(fastingSessions.id, id));
      return session || null;
    } catch (error) {
      return await getFastingSessionViaSupabase(id) as any;
    }
  }

  async updateFastingSession(id: string, updates: Partial<FastingSession>): Promise<FastingSession> {
    try {
      const [updated] = await db
        .update(fastingSessions)
        .set(updates)
        .where(eq(fastingSessions.id, id))
        .returning();
      return updated;
    } catch (error) {
      return await updateFastingSessionViaSupabase(id, updates) as any;
    }
  }

  /** Ends a fast. Status is `completed` only when the goal was reached; otherwise `stopped`. */
  async completeFastingSession(id: string, endedAt: Date = new Date()): Promise<FastingSession> {
    let completed: FastingSession | undefined;
    try {
      const [existing] = await db.select().from(fastingSessions).where(eq(fastingSessions.id, id));
      if (!existing) throw new Error('Fasting session not found');
      const outcome = fastingOutcome(existing.startTime, existing.targetDuration, endedAt);
      [completed] = await db
        .update(fastingSessions)
        .set({
          status: outcome.status,
          endTime: endedAt,
          completedAt: endedAt,
          actualDuration: outcome.actualDuration,
        })
        .where(eq(fastingSessions.id, id))
        .returning();
    } catch (error) {
      completed = await completeFastingSessionViaSupabase(id, endedAt) as any;
    }
    
    // Check for fasting achievements
    if (completed) {
      try {
        await this.checkAndCreateAchievements(completed.userId);
      } catch (error) {
        console.warn('Achievement check after fast failed:', error);
      }
    }
    
    return completed as FastingSession;
  }

  async getUserActiveFastingSession(userId: string): Promise<FastingSession | null> {
    try {
      const [session] = await db
        .select()
        .from(fastingSessions)
        .where(and(
          eq(fastingSessions.userId, userId),
          eq(fastingSessions.status, 'active')
        ))
        .orderBy(desc(fastingSessions.createdAt))
        .limit(1);
      return session || null;
    } catch (error) {
      return await getUserActiveFastingSessionViaSupabase(userId) as any;
    }
  }

  // Water intake management
  async updateWaterIntake(userId: string, date: Date, glasses: number, containers?: WaterContainers | null): Promise<WaterIntake> {
    if (!getDatabaseUrl()) {
      return await upsertWaterIntakeViaSupabase(userId, date, glasses, containers) as any;
    }

    try {
      const existing = await this.getUserWaterIntake(userId, date);
      const canonical = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

      if (existing) {
        const [updated] = await db
          .update(waterIntake)
          .set({ glasses, date: canonical })
          .where(eq(waterIntake.id, existing.id))
          .returning();
        if (updated) {
          if (containers !== undefined) {
            await upsertWaterIntakeViaSupabase(userId, canonical, glasses, containers).catch(() => undefined);
          }
          return updated;
        }
      }

      const [created] = await db
        .insert(waterIntake)
        .values({
          userId,
          date: canonical,
          glasses
        })
        .returning();
      if (containers !== undefined) {
        await upsertWaterIntakeViaSupabase(userId, canonical, glasses, containers).catch(() => undefined);
      }
      return created;
    } catch {
      return await upsertWaterIntakeViaSupabase(userId, date, glasses, containers) as any;
    }
  }

  // Update daily stats (including water consumption)
  async updateUserDailyStats(
    userId: string,
    date: Date,
    updates: { waterGlasses?: number; waterContainers?: WaterContainers | null },
  ): Promise<{ waterGlasses: number }> {
    if (updates.waterGlasses !== undefined) {
      const waterRecord = await this.updateWaterIntake(userId, date, updates.waterGlasses, updates.waterContainers);
      return { waterGlasses: waterRecord.glasses };
    }
    
    // Return current water intake if no updates
    const waterRecord = await this.getUserWaterIntake(userId, date);
    return { waterGlasses: waterRecord?.glasses || 0 };
  }

  // Subscription operations
  async getUserSubscription(userId: string): Promise<Subscription | undefined> {
    try {
      const [subscription] = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.userId, userId))
        .orderBy(desc(subscriptions.createdAt))
        .limit(1);
      return subscription;
    } catch (error) {
      console.error('Failed to get user subscription:', error);
      return undefined;
    }
  }

  async createSubscription(subscription: InsertSubscription): Promise<Subscription> {
    const [created] = await db
      .insert(subscriptions)
      .values(subscription)
      .returning();
    return created;
  }

  async updateSubscription(userId: string, updates: Partial<InsertSubscription>): Promise<Subscription> {
    const [updated] = await db
      .update(subscriptions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(subscriptions.userId, userId))
      .returning();
    return updated;
  }

  async createSubscriptionTransaction(transaction: InsertSubscriptionTransaction): Promise<SubscriptionTransaction> {
    const [created] = await db
      .insert(subscriptionTransactions)
      .values(transaction)
      .returning();
    return created;
  }

  async getSubscriptionByRevenueCatUserId(revenueCatUserId: string): Promise<Subscription | undefined> {
    try {
      const [subscription] = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.revenueCatUserId, revenueCatUserId))
        .limit(1);
      return subscription;
    } catch (error) {
      console.error('Failed to get subscription by RevenueCat user ID:', error);
      return undefined;
    }
  }

  async updateSubscriptionFromWebhook(webhookData: any): Promise<void> {
    try {
      // Extract relevant data from RevenueCat webhook
      const appUserId = webhookData.event?.app_user_id;
      const eventType = webhookData.event?.type;
      const productId = webhookData.event?.product_id;
      const purchasedAt = webhookData.event?.purchased_at ? new Date(webhookData.event.purchased_at) : new Date();
      const expiresAt = webhookData.event?.expiration_at ? new Date(webhookData.event.expiration_at) : null;
      
      if (!appUserId) {
        console.error('No app_user_id found in webhook data');
        return;
      }

      // Find or create subscription record
      let subscription = await this.getSubscriptionByRevenueCatUserId(appUserId);
      
      if (!subscription) {
        // Try to find by user ID instead (if appUserId matches our user ID)
        subscription = await this.getUserSubscription(appUserId);
      }

      // Determine subscription status and tier based on event type
      let status = 'inactive';
      let tier = 'free';
      
      if (eventType === 'INITIAL_PURCHASE' || eventType === 'RENEWAL' || eventType === 'PRODUCT_CHANGE') {
        status = 'active';
        tier = productId?.includes('pro') ? 'pro' : 'premium';
      } else if (eventType === 'CANCELLATION') {
        status = 'cancelled';
      } else if (eventType === 'EXPIRATION') {
        status = 'expired';
        tier = 'free';
      }

      if (subscription) {
        // Update existing subscription
        await db
          .update(subscriptions)
          .set({
            status,
            tier,
            productId,
            purchasedAt,
            expiresAt,
            updatedAt: new Date(),
            ...(eventType === 'CANCELLATION' && { cancelledAt: new Date() })
          })
          .where(eq(subscriptions.id, subscription.id));
      } else if (appUserId) {
        // Create new subscription if we have enough info
        await this.createSubscription({
          userId: appUserId,
          revenueCatUserId: appUserId,
          productId: productId || 'unknown',
          entitlementId: tier,
          status,
          tier,
          purchasedAt,
          expiresAt,
          environment: 'production'
        });
      }

      // Create transaction record
      if (subscription || appUserId) {
        await this.createSubscriptionTransaction({
          subscriptionId: subscription?.id || 0, // Will need to be handled better
          userId: appUserId,
          transactionId: webhookData.event?.transaction_id || 'unknown',
          originalTransactionId: webhookData.event?.original_transaction_id,
          productId: productId || 'unknown',
          eventType,
          purchasedAt,
          expiresAt,
          webhookEventId: webhookData.event?.id,
          rawWebhookData: webhookData
        });
      }

      console.log(`✅ Processed subscription webhook: ${eventType} for user ${appUserId}`);

    } catch (error) {
      console.error('❌ Failed to process subscription webhook:', error);
      throw error;
    }
  }

  async deleteAllUserData(userId: string): Promise<{counts: Record<string, number>}> {
    console.log(`🗑️ Starting complete data deletion for user: ${userId.substring(0, 8)}...`);
    
    if (!getDatabaseUrl() || !isDbReady() || !db) {
      return deleteAllUserDataViaSupabase(userId);
    }

    const counts: Record<string, number> = {};
    
    // Use transaction to ensure atomicity - all or nothing
    return await db.transaction(async (tx) => {
      try {
        // 1. Delete subscription transactions (child of subscriptions)
        const deletedSubTransactions = await tx
          .delete(subscriptionTransactions)
          .where(eq(subscriptionTransactions.userId, userId))
          .returning({ id: subscriptionTransactions.id });
        counts.subscriptionTransactions = deletedSubTransactions.length;

        // 2. Delete achievements
        const deletedAchievements = await tx
          .delete(achievements)
          .where(eq(achievements.userId, userId))
          .returning({ id: achievements.id });
        counts.achievements = deletedAchievements.length;

        // 3. Delete water intake records
        const deletedWaterIntake = await tx
          .delete(waterIntake)
          .where(eq(waterIntake.userId, userId))
          .returning({ id: waterIntake.id });
        counts.waterIntake = deletedWaterIntake.length;

        // 4. Delete fasting sessions
        const deletedFastingSessions = await tx
          .delete(fastingSessions)
          .where(eq(fastingSessions.userId, userId))
          .returning({ id: fastingSessions.id });
        counts.fastingSessions = deletedFastingSessions.length;

        // 5. Delete meal foods (child of meals) for user's meals
        const userMealIds = await tx
          .select({ id: meals.id })
          .from(meals)
          .where(eq(meals.userId, userId));
        
        if (userMealIds.length > 0) {
          const deletedMealFoods = await tx
            .delete(mealFoods)
            .where(inArray(mealFoods.mealId, userMealIds.map(m => m.id)))
            .returning({ id: mealFoods.id });
          counts.mealFoods = deletedMealFoods.length;
        } else {
          counts.mealFoods = 0;
        }

        // 6. Delete recipe ingredients (child of recipes) for user's recipes
        const userRecipeIds = await tx
          .select({ id: recipes.id })
          .from(recipes)
          .where(eq(recipes.userId, userId));
        
        if (userRecipeIds.length > 0) {
          const deletedRecipeIngredients = await tx
            .delete(recipeIngredients)
            .where(inArray(recipeIngredients.recipeId, userRecipeIds.map(r => r.id)))
            .returning({ id: recipeIngredients.id });
          counts.recipeIngredients = deletedRecipeIngredients.length;
        } else {
          counts.recipeIngredients = 0;
        }

        // 7. Delete meals
        const deletedMeals = await tx
          .delete(meals)
          .where(eq(meals.userId, userId))
          .returning({ id: meals.id });
        counts.meals = deletedMeals.length;

        // 8. Delete recipes
        const deletedRecipes = await tx
          .delete(recipes)
          .where(eq(recipes.userId, userId))
          .returning({ id: recipes.id });
        counts.recipes = deletedRecipes.length;

        // 9. Delete subscriptions
        const deletedSubscriptions = await tx
          .delete(subscriptions)
          .where(eq(subscriptions.userId, userId))
          .returning({ id: subscriptions.id });
        counts.subscriptions = deletedSubscriptions.length;

        const totalDeleted = Object.values(counts).reduce((sum, count) => sum + count, 0);
        console.log(`✅ Successfully deleted all user data for ${userId.substring(0, 8)}...`);
        console.log(`📊 Deletion summary:`, counts);
        console.log(`🔢 Total records deleted: ${totalDeleted}`);
        
        return { counts };

      } catch (error) {
        console.error(`❌ Error during data deletion for user ${userId.substring(0, 8)}...`, error);
        throw error;
      }
    });
  }
}

export const storage = new DatabaseStorage();
