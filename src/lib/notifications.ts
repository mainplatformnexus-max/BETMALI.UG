import { ref, push, set, serverTimestamp } from "firebase/database";
import { database } from "./firebase";

export type NotificationType = 
  | "bet_placed" 
  | "bet_won" 
  | "bet_lost" 
  | "deposit" 
  | "withdraw" 
  | "referred" 
  | "bonus_claimed" 
  | "new_device_login";

export interface NotificationData {
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  createdAt: object;
}

export const createNotification = async (userId: string, data: Omit<NotificationData, "read" | "createdAt">) => {
  try {
    if (!userId) return;
    const notificationsRef = ref(database, `notifications/${userId}`);
    const newNotifRef = push(notificationsRef);
    await set(newNotifRef, {
      ...data,
      read: false,
      createdAt: serverTimestamp(),
    });
    console.log("Notification saved successfully to Firebase");
  } catch (error) {
    console.error("Error creating notification:", error);
  }
};
