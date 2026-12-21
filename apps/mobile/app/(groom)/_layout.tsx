import React from "react";
import { Tabs } from "expo-router";
import {
  ClipboardList,
  UtensilsCrossed,
  Eye,
  Package,
  User,
} from "lucide-react-native";

const TAB_ICON_SIZE = 26;
const ACTIVE_COLOR = "#1B4F72";
const INACTIVE_COLOR = "#9CA3AF";

export default function GroomTabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: "#1B4F72" },
        headerTintColor: "#FFFFFF",
        headerTitleStyle: { fontWeight: "bold", fontSize: 18 },
        tabBarActiveTintColor: ACTIVE_COLOR,
        tabBarInactiveTintColor: INACTIVE_COLOR,
        tabBarStyle: {
          height: 80,
          paddingBottom: 16,
          paddingTop: 8,
          borderTopWidth: 1,
          borderTopColor: "#E5E7EB",
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="tasks"
        options={{
          title: "Gorevler",
          tabBarIcon: ({ color }) => (
            <ClipboardList size={TAB_ICON_SIZE} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="feeding"
        options={{
          title: "Beslenme",
          tabBarIcon: ({ color }) => (
            <UtensilsCrossed size={TAB_ICON_SIZE} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="observations"
        options={{
          title: "Gozlem",
          tabBarIcon: ({ color }) => (
            <Eye size={TAB_ICON_SIZE} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="stock"
        options={{
          title: "Stok",
          tabBarIcon: ({ color }) => (
            <Package size={TAB_ICON_SIZE} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: ({ color }) => (
            <User size={TAB_ICON_SIZE} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
