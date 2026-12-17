import React from 'react';
import { toast } from '@/components/ui';
import { ReplyTerminalUnsupportedError, startReplyTerminal } from '@/components/chat/markdown/replyTerminal';
import { useThemeSystem } from '@/contexts/useThemeSystem';
import { useEffectiveDirectory } from '@/hooks/useEffectiveDirectory';
import { useQuotaReading } from '@/hooks/useQuotaReading';
import { useRuntimeAPIs } from '@/hooks/useRuntimeAPIs';
import { useI18n } from '@/lib/i18n';
import { openMobileWorkspace } from '@/lib/mobileWorkspaceTabs';
import { opencodeClient } from '@/lib/opencode/client';
import { getRuntimeKey } from '@/lib/runtime-switch';
import { useUIStore } from '@/stores/useUIStore';
import { connectionNeedsAuth, type CredentialConnection } from './providerAuth';

export const CLAUDE_AGENT_PROVIDER_ID = 'claude-agent';
const SIGN_IN_COMMAND = 'claude auth login';

export const useClaudeAgentLogin = (credentials: readonly CredentialConnection[], enabled: boolean) => {
  const { t } = useI18n();
  const { terminal, runtime } = useRuntimeAPIs();
  const { currentTheme } = useThemeSystem();
  const chatDirectory = useEffectiveDirectory();
  const pending = React.useRef(false);
  const signedOut = t('settings.usage.page.state.claudeSignedOutTitle');
  const loginExpired = useQuotaReading('claude', enabled)?.loginExpired === true;

  const marked = enabled && loginExpired
    ? credentials.map((credential): CredentialConnection => credential.method === 'external' && !credential.status
      ? { ...credential, status: { status: 'needs_auth', message: signedOut } }
      : credential)
    : credentials;
  const needed = marked.find((credential) => credential.method === 'external' && connectionNeedsAuth(credential) && !credential.status?.url);
  const runnable = needed?.status?.message === signedOut || needed?.status?.message.includes(`\`${SIGN_IN_COMMAND}\``) === true;

  const start = async () => {
    const directory = chatDirectory ?? opencodeClient.getDirectory();
    if (pending.current || !directory) return;
    pending.current = true;
    const runtimeKey = getRuntimeKey();
    const isCurrent = () => runtimeKey === getRuntimeKey();
    const settings = useUIStore.getState();
    try {
      const tabId = await startReplyTerminal({
        terminal,
        directory,
        command: SIGN_IN_COMMAND,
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
      pending.current = false;
    }
  };

  return {
    credentials: marked,
    signIn: enabled && runnable && !runtime.isVSCode ? () => { void start(); } : null,
  };
};
