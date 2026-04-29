"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { api, getToken, BACKEND_URL } from "@/lib/api";
import { useAuth } from "./AuthContext";
import Swal from "sweetalert2";

// Attach Pusher to window so Echo can find it
if (typeof window !== 'undefined') {
  (window as any).Pusher = Pusher;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  readStatus: boolean;
  leadId?: string;
  createdAt: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  refreshNotifications: () => void;
}

const NotificationContext = createContext<NotificationContextType>({
  notifications: [],
  unreadCount: 0,
  markAsRead: () => { },
  markAllAsRead: () => { },
  refreshNotifications: () => { },
});

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user } = useAuth();

  const fetchNotifications = useCallback(async () => {
    try {
      const [notifRes, countRes] = await Promise.all([
        api.get("/notifications?limit=30"),
        api.get("/notifications/unread-count"),
      ]);
      setNotifications(notifRes.data);
      setUnreadCount(typeof countRes.data === 'object' ? countRes.data.count : countRes.data);
    } catch {
      // Silently fail
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchNotifications();
  }, [user, fetchNotifications]);

  useEffect(() => {
    if (!user) return;
    const token = getToken();
    if (!token) return;

    const echo = new Echo({
      broadcaster: 'pusher',
      key: process.env.NEXT_PUBLIC_PUSHER_APP_KEY || '',
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || '',
      forceTLS: true,
      authEndpoint: `${BACKEND_URL}/api/broadcasting/auth`,
      auth: {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      },
    });

    const channel = echo.private(`App.Models.User.${user.id}`);

    channel.listen('.newNotification', (e: any) => {
      const notification = e as Notification;

      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);

      // Play notification sound
      try {
        const audio = new Audio('/notification.mp3');
        audio.play().catch(() => { /* autoplay policy - sound plays after user interaction */ });
      } catch { /* ignore */ }

      Swal.fire({
        title: notification.title,
        text: notification.message,
        icon: 'info',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 5000,
        timerProgressBar: true,
        didOpen: (toastEl) => {
          toastEl.addEventListener('mouseenter', Swal.stopTimer);
          toastEl.addEventListener('mouseleave', Swal.resumeTimer);
          toastEl.addEventListener('click', () => {
            Swal.close();
          });
        }
      });
    });

    return () => {
      echo.disconnect();
    };
  }, [user]);

  const markAsRead = async (id: string) => {
    const notif = notifications.find(n => n.id === id);
    if (notif?.type === "ASSIGNMENT") return;

    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readStatus: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Silently fail
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((prev) => {
        const next = prev.map((n) => (n.type === "ASSIGNMENT" ? n : { ...n, readStatus: true }));
        setUnreadCount(next.filter(n => !n.readStatus).length);
        return next;
      });
    } catch {
      // Silently fail
    }
  };

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, markAsRead, markAllAsRead, refreshNotifications: fetchNotifications }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
