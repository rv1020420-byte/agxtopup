/**
 * অ্যাডমিন ইমেইল তালিকা।
 * শুধু এই ইমেইলগুলো (ইমেইল ভেরিফায়েড হলে) অ্যাডমিন প্যানেলে প্রবেশ করতে পারবে।
 * একই ইমেইলগুলো `firestore.rules` ফাইলের `isAdmin()` ফাংশনেও বসিয়ে দিন।
 */
export const ADMIN_EMAILS: string[] = [
  // উদাহরণ: 'your-admin-email@gmail.com'
];

export function isAdminEmail(email?: string | null, emailVerified?: boolean): boolean {
  if (!email) return false;
  if (emailVerified !== true) return false;
  const normalized = email.trim().toLowerCase();
  return ADMIN_EMAILS.some((entry) => entry.trim().toLowerCase() === normalized);
}
