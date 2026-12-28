import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface SaveAccountPromptProps {
  isOpen: boolean;
  onCreateAccount: () => void;
  onDismiss: () => void;
}

export function SaveAccountPrompt({ isOpen, onCreateAccount, onDismiss }: SaveAccountPromptProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onDismiss(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display pr-8 pt-1 text-2xl">Create an account to save</DialogTitle>
          <DialogDescription className="text-[15px]">
            Meals are saved to your account, so they're there on any phone you use.
          </DialogDescription>
        </DialogHeader>
        <Button className="h-12 text-base" onClick={onCreateAccount}>Create account</Button>
        <Button variant="ghost" onClick={onDismiss}>Not now</Button>
      </DialogContent>
    </Dialog>
  );
}
