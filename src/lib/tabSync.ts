import type { WritableDataFileName } from './driveClient';

export const TAB_SYNC_CHANNEL_NAME = 'pilotage_git_sync_v1';

export interface TabSyncEvent {
  type: 'FILE_UPDATED';
  fileName: WritableDataFileName;
  revisionId: string | null;
  senderId: string;
  timestamp: string;
}

export interface TabSyncHandle {
  readonly tabId: string;
  notifyFileUpdated: (fileName: WritableDataFileName, revisionId: string | null) => void;
  close: () => void;
}

function generateTabId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Coordonne plusieurs onglets ouverts sur Pilotage Git via BroadcastChannel,
 * avec repli optionnel visibilitychange / focus (Couche 1).
 * Les événements provenant d'un autre onglet permettent :
 * - un rafraîchissement silencieux si aucun brouillon local n'est en cours ;
 * - l'affichage d'un bandeau de conflit conservant le brouillon sinon.
 */
export function createTabSync(
  onRemoteUpdate: (event: TabSyncEvent) => void,
  channelName = TAB_SYNC_CHANNEL_NAME,
  onFocusOrVisibilitySync?: () => void,
): TabSyncHandle {
  const tabId = generateTabId();
  const channel =
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(channelName) : null;

  if (channel) {
    channel.onmessage = (msg: MessageEvent<unknown>) => {
      const data = msg.data as Partial<TabSyncEvent> | null;
      if (
        !data ||
        data.type !== 'FILE_UPDATED' ||
        typeof data.senderId !== 'string' ||
        data.senderId === tabId ||
        typeof data.fileName !== 'string'
      ) {
        return;
      }
      onRemoteUpdate(data as TabSyncEvent);
    };
  }

  const handleFocus = () => {
    onFocusOrVisibilitySync?.();
  };

  const handleVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      onFocusOrVisibilitySync?.();
    }
  };

  if (onFocusOrVisibilitySync) {
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleFocus);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }
  }

  return {
    tabId,
    notifyFileUpdated(fileName, revisionId) {
      if (!channel) return;
      const event: TabSyncEvent = {
        type: 'FILE_UPDATED',
        fileName,
        revisionId,
        senderId: tabId,
        timestamp: new Date().toISOString(),
      };
      channel.postMessage(event);
    },
    close() {
      if (onFocusOrVisibilitySync) {
        if (typeof window !== 'undefined') {
          window.removeEventListener('focus', handleFocus);
        }
        if (typeof document !== 'undefined') {
          document.removeEventListener('visibilitychange', handleVisibilityChange);
        }
      }
      channel?.close();
    },
  };
}
