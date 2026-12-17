import { useQuotaReading } from '@/hooks/useQuotaReading';
import { useI18n } from '@/lib/i18n';
import { connectionNeedsAuth, type CredentialConnection } from './providerAuth';

export const CLAUDE_AGENT_PROVIDER_ID = 'claude-agent';
export const CLAUDE_SIGN_IN_COMMAND = 'claude auth login';

export const useClaudeAgentLogin = (credentials: readonly CredentialConnection[], enabled: boolean) => {
  const { t } = useI18n();
  const signedOut = t('settings.usage.page.state.claudeSignedOutTitle');
  const loginExpired = useQuotaReading('claude', enabled)?.loginExpired === true;

  const marked = enabled && loginExpired
    ? credentials.map((credential): CredentialConnection => credential.method === 'external' && !credential.status
      ? { ...credential, status: { status: 'needs_auth', message: signedOut } }
      : credential)
    : credentials;
  const needed = marked.find((credential) => credential.method === 'external' && connectionNeedsAuth(credential) && !credential.status?.url);
  const runnable = needed?.status?.message === signedOut || needed?.status?.message.includes(`\`${CLAUDE_SIGN_IN_COMMAND}\``) === true;

  return { credentials: marked, terminalSignIn: enabled && runnable };
};
