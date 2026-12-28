import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { useMeals } from '@/app/data';
import { useSnack } from '@/app/snack';
import { Panel } from '@/app/ui';
import { hasAiPermission, withdrawAiPermission } from '@/components/AiPermission';
import { Button } from '@/components/ui/button';
import { refreshAppData } from '@/lib/appRefresh';
import { apiRequest } from '@/lib/queryClient';

const LOCAL_COPIES = [
  'bytewise_fasting_session', 'bytewise_fasting_active', 'bytewise_fasting_history', 'bytewise_fasting_milestones',
  'bytewise_nutrition_analyzer', 'weeklyMeals', 'dailyStats', 'fastingStatus', 'waterHistoryByDate', 'waterContainersByDate',
];

export function YourDataSection() {
  const { meals } = useMeals();
  const snack = useSnack();
  const [exporting, setExporting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [aiAllowed, setAiAllowed] = useState(hasAiPermission);
  const days = new Set(meals.map((meal: any) => String(meal.date).slice(0, 10))).size;

  const download = async () => {
    setExporting(true);
    try {
      const { generateProgressReportPDF } = await import('@/utils/pdfExport');
      if (!(await generateProgressReportPDF())) throw new Error('No report was made');
      snack('Your report is ready.');
    } catch (error) {
      console.error('PDF export failed:', error);
      snack("The report couldn't be made. Check your connection and try again.", { tone: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const deleteLogs = async () => {
    setDeleting(true);
    try {
      await apiRequest('DELETE', '/api/user/delete-data');
      LOCAL_COPIES.forEach((key) => localStorage.removeItem(key));
      window.dispatchEvent(new CustomEvent('reload-meal-data'));
      await refreshAppData();
      setConfirming(false);
      snack('Your logs were deleted.');
    } catch {
      snack("Your logs couldn't be deleted. Try again.", { tone: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="data-management-panel">
      <Panel className="p-4">
        <h2 className="font-display text-lg font-semibold">30-day report</h2>
        <p className="mt-1 text-[15px] text-soft">
          A PDF of your meals, nutrients, water, fasting, awards and shared activity, with Apple Health if you've connected it.
          You've logged {meals.length} {meals.length === 1 ? 'food' : 'foods'} on {days} {days === 1 ? 'day' : 'days'}.
        </p>
        <Button onClick={() => void download()} disabled={exporting} className="mt-4 h-12 w-full text-base font-semibold" data-testid="button-download-pdf">
          {exporting ? <Loader2 className="animate-spin" /> : <Download />} {exporting ? 'Making your report' : 'Download report'}
        </Button>
      </Panel>
      <Panel className="p-4">
        <h2 className="font-display text-lg font-semibold">Google's AI</h2>
        <p className="mt-1 text-[15px] text-soft" data-testid="text-ai-permission">
          {aiAllowed
            ? 'You allowed food photos and logged meals to be sent to Google Gemini when you use an AI feature.'
            : "Your photos and logged meals aren't sent. You'll be asked if you use an AI feature."}
        </p>
        {aiAllowed && (
          <Button variant="outline" className="mt-4 h-12 w-full text-base" onClick={() => { withdrawAiPermission(); setAiAllowed(false); }} data-testid="button-withdraw-ai">
            Stop allowing this
          </Button>
        )}
      </Panel>
      <Panel className="p-4">
        <h2 className="font-display text-lg font-semibold">Start over</h2>
        <p className="mt-1 text-[15px] text-soft">
          Deletes your meals, water, fasts, recipes and awards. Your account, details, goals, photos, friends and shared posts stay. This can't be undone.
        </p>
        {confirming ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button variant="outline" className="h-12 text-base" onClick={() => setConfirming(false)} disabled={deleting}>Keep them</Button>
            <Button className="h-12 bg-danger text-base font-semibold text-white hover:bg-danger/90" onClick={() => void deleteLogs()} disabled={deleting} data-testid="button-confirm-delete-logs">
              {deleting && <Loader2 className="animate-spin" />} Delete
            </Button>
          </div>
        ) : (
          <Button variant="outline" className="mt-4 h-12 w-full text-base text-danger" onClick={() => setConfirming(true)} data-testid="button-delete-logs">
            Delete my logs
          </Button>
        )}
      </Panel>
    </div>
  );
}
