import React from 'react';
import { runAfterGuestPageLeave } from '@/lib/guests/page-dirty';
import { connectMobileWorkspaceOpener, type MobileWorkspaceRequest } from '@/lib/mobileWorkspaceTabs';
import { useUIStore } from '@/stores/useUIStore';

export const useMobileWorkspaceOpener = (open: (request: MobileWorkspaceRequest) => void) => {
  React.useEffect(() => {
    let mounted = true;
    const disconnect = connectMobileWorkspaceOpener((request, revalidate) => runAfterGuestPageLeave(() => {
      if (!mounted) return false;
      useUIStore.getState().setOpenGuestPage(null);
      open(request);
      return true;
    }, revalidate));
    return () => {
      mounted = false;
      disconnect();
    };
  }, [open]);
};
