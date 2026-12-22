/**
 * Telegram বট নোটিফিকেশন কনফিগারেশন।
 * এখানে আপনার বট টোকেন ও অ্যাডমিন চ্যাট আইডি বসান।
 *
 * নিরাপত্তা পরামর্শ: প্রোডাকশনে ব্রাউজার কোডে botToken না রেখে একটি
 * সার্ভার বা Firebase Cloud Function-এ webhookUrl হিসেবে বসানো নিরাপদ।
 */
export const TELEGRAM_CONFIG = {
  botToken: '', // BotFather থেকে পাওয়া টোকেন
  chatId: '', // অ্যাডমিন গ্রুপ বা ব্যক্তিগত Telegram Chat ID
  adminPanelUrl: '', // যেমন: https://your-domain.com/#admin
};

export interface TelegramOrderNotice {
  type: 'order' | 'deposit';
  id: string;
  userName: string;
  userEmail: string;
  productName?: string;
  packageName?: string;
  qty?: number;
  amount: number;
  method: string;
  uidOrPhone?: string;
  trxId?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function sendTelegramAdminNotice(notice: TelegramOrderNotice): Promise<boolean> {
  const token = TELEGRAM_CONFIG.botToken.trim();
  const chatId = TELEGRAM_CONFIG.chatId.trim();
  if (!token || !chatId) {
    return false;
  }

  const lines =
    notice.type === 'order'
      ? [
          '🛒 <b>নতুন অর্ডার এসেছে — AGXTOPUP</b>',
          `🆔 অর্ডার: <code>${escapeHtml(notice.id)}</code>`,
          `👤 নাম: ${escapeHtml(notice.userName)}`,
          `📧 ইমেইল: ${escapeHtml(notice.userEmail)}`,
          `📦 প্রোডাক্ট: ${escapeHtml(notice.productName || '-')}`,
          `🎁 প্যাকেজ: ${escapeHtml(notice.packageName || '-')} × ${notice.qty || 1}`,
          `💰 দাম: <b>৳${notice.amount}</b>`,
          `💳 পদ্ধতি: ${escapeHtml(notice.method)}`,
          notice.uidOrPhone ? `🎮 UID/ফোন: <code>${escapeHtml(notice.uidOrPhone)}</code>` : '',
          notice.trxId ? `🔖 TrxID: <code>${escapeHtml(notice.trxId)}</code>` : '',
        ].filter(Boolean)
      : [
          '💳 <b>নতুন অ্যাড মানি অনুরোধ — AGXTOPUP</b>',
          `🆔 ডিপোজিট: <code>${escapeHtml(notice.id)}</code>`,
          `👤 নাম: ${escapeHtml(notice.userName)}`,
          `📧 ইমেইল: ${escapeHtml(notice.userEmail)}`,
          `💰 পরিমাণ: <b>৳${notice.amount}</b>`,
          `🏦 পদ্ধতি: ${escapeHtml(notice.method)}`,
          notice.trxId ? `🔖 TrxID: <code>${escapeHtml(notice.trxId)}</code>` : '',
        ].filter(Boolean);

  const panelUrl =
    TELEGRAM_CONFIG.adminPanelUrl.trim() ||
    (typeof window !== 'undefined' ? `${window.location.origin}/#admin` : '');

  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text: lines.join('\n'),
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };

  if (panelUrl && /^https?:\/\//i.test(panelUrl)) {
    payload.reply_markup = {
      inline_keyboard: [[{ text: '🛠️ অ্যাডমিন প্যানেল খুলুন', url: panelUrl }]],
    };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}
