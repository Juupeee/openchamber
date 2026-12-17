import React from 'react';
import { toast } from '@/components/ui';
import { Button } from '@/components/ui/button';
import { ReplyTerminalUnsupportedError, startReplyTerminal } from '@/components/chat/markdown/replyTerminal';
import { useThemeSystem } from '@/contexts/useThemeSystem';
import { useEffectiveDirectory } from '@/hooks/useEffectiveDirectory';
import { useRuntimeAPIs } from '@/hooks/useRuntimeAPIs';
import { useI18n } from '@/lib/i18n';
import { nodeIdOfLocation } from '@/lib/locations/location';
import { openMobileWorkspace } from '@/lib/mobileWorkspaceTabs';
import { opencodeClient } from '@/lib/opencode/client';
import { getRuntimeKey } from '@/lib/runtime-switch';
import { useUIStore } from '@/stores/useUIStore';
import { CLAUDE_SIGN_IN_COMMAND } from './claudeAgentLogin';

export const ClaudeTerminalSignInButton: React.FC<{ account: string; disabled: boolean }> = ({ account, disabled }) => {
  const { t } = useI18n();
  const { terminal, runtime } = useRuntimeAPIs();
  const { currentTheme } = useThemeSystem();
  const directory = useEffectiveDirectory() ?? opencodeClient.getDirectory();
  const [starting, setStarting] = React.useState(false);
  if (runtime.isVSCode || !directory || nodeIdOfLocation(directory) !== null) return null;

  const start = async () => {
    setStarting(true);
    const runtimeKey = getRuntimeKey();
    const isCurrent = () => runtimeKey === getRuntimeKey();
    const settings = useUIStore.getState();
    try {
      const tabId = await startReplyTerminal({
        terminal,
        directory,
        command: CLAUDE_SIGN_IN_COMMAND,
        shell: settings.terminalShell,
        loginShells: settings.terminalLoginShells,
        createOptions: {
          cols: 80,
          rows: 24,
          themeMode: currentTheme.metadata.variant === 'light' ? 'light' : 'dark',
          terminalBackground: currentTheme.colors.surface.background,
          terminalForeground: currentTheme.colors.syntax.base.foreground,
        },
        isCurrent,
      });
      if (!tabId) return;
      settings.setSettingsDialogOpen(false);
      if (!openMobileWorkspace({ tab: 'terminal' })) settings.openContextPanelTab(directory, { mode: 'terminal' });
    } catch (error) {
      if (isCurrent()) {
        toast.error(t('terminalView.error.startSessionFailed'), {
          description: error instanceof Error && !(error instanceof ReplyTerminalUnsupportedError) ? error.message : undefined,
        });
      }
    } finally {
      setStarting(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="xs"
      disabled={disabled || starting}
      className="!font-normal shrink-0"
      onClick={() => { void start(); }}
      aria-label={t('settings.providers.accounts.signInAria', { account })}
    >
      {t('settings.providers.accounts.signInAgain')}
    </Button>
  );
};
