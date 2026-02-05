import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Settings, Crown, LogOut, Edit } from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/utils/auth/useAuth";
import { useRouter } from "expo-router";
import { Image } from "expo-image";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { auth, isReady, signOut } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: profileData, isLoading: profileLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const response = await fetch("/api/profile");
      if (!response.ok) throw new Error("Failed to fetch profile");
      return response.json();
    },
    enabled: isReady && !!auth,
  });

  const { data: subscriptionData } = useQuery({
    queryKey: ["subscription"],
    queryFn: async () => {
      const response = await fetch("/api/subscription/status");
      if (!response.ok) throw new Error("Failed to fetch subscription");
      return response.json();
    },
    enabled: isReady && !!auth,
  });

  const upgradeMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/subscription/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription_status: "premium" }),
      });
      if (!response.ok) throw new Error("Failed to upgrade");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
      Alert.alert("Success", "Upgraded to Premium! 🎉");
    },
    onError: () => {
      Alert.alert("Error", "Failed to upgrade subscription");
    },
  });

  const handleSignOut = async () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await signOut();
        },
      },
    ]);
  };

  if (!isReady || profileLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#fff",
        }}
      >
        <ActivityIndicator size="large" color="#FF4458" />
      </View>
    );
  }

  const profile = profileData?.profile;

  if (!profile) {
    return (
      <View
        style={{ flex: 1, backgroundColor: "#fff", paddingTop: insets.top }}
      >
        <StatusBar style="dark" />
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
        >
          <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 20 }}>
            Complete Your Profile
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/profile-setup")}
            style={{
              backgroundColor: "#FF4458",
              paddingHorizontal: 32,
              paddingVertical: 16,
              borderRadius: 12,
            }}
          >
            <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>
              Set Up Profile
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const isPremium = subscriptionData?.is_premium;

  return (
    <View style={{ flex: 1, backgroundColor: "#fff", paddingTop: insets.top }}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ paddingHorizontal: 20, paddingVertical: 16 }}>
          <Text style={{ fontSize: 28, fontWeight: "bold", color: "#1F2937" }}>
            Profile
          </Text>
        </View>

        {/* Profile Card */}
        <View
          style={{
            marginHorizontal: 20,
            backgroundColor: "#F9FAFB",
            borderRadius: 16,
            padding: 20,
            marginBottom: 20,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
            <Image
              source={{
                uri: profile.photo_1 || "https://via.placeholder.com/80",
              }}
              style={{ width: 80, height: 80, borderRadius: 40 }}
              contentFit="cover"
            />

            <View style={{ flex: 1 }}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <Text
                  style={{ fontSize: 24, fontWeight: "bold", color: "#1F2937" }}
                >
                  {profile.name}
                </Text>
                <Text style={{ fontSize: 20, color: "#6B7280" }}>
                  {profile.age}
                </Text>
              </View>
              <Text style={{ fontSize: 14, color: "#6B7280", marginTop: 4 }}>
                {profile.city}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => router.push("/profile-setup")}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: "#fff",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Edit size={20} color="#FF4458" />
            </TouchableOpacity>
          </View>

          {profile.bio && (
            <Text
              style={{
                fontSize: 14,
                color: "#374151",
                marginTop: 16,
                lineHeight: 20,
              }}
            >
              {profile.bio}
            </Text>
          )}
        </View>

        {/* Subscription Card */}
        {!isPremium && (
          <View
            style={{
              marginHorizontal: 20,
              backgroundColor: "#FFF7ED",
              borderRadius: 16,
              padding: 20,
              marginBottom: 20,
              borderWidth: 2,
              borderColor: "#FFD700",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                marginBottom: 12,
              }}
            >
              <Crown size={32} color="#FFD700" />
              <Text
                style={{ fontSize: 20, fontWeight: "bold", color: "#1F2937" }}
              >
                Upgrade to Premium
              </Text>
            </View>

            <Text style={{ fontSize: 14, color: "#6B7280", marginBottom: 16 }}>
              Get unlimited swipes and access to all premium features for
              R49/month
            </Text>

            <View style={{ gap: 8, marginBottom: 16 }}>
              <Text style={{ fontSize: 14, color: "#374151" }}>
                ✓ Unlimited swipes
              </Text>
              <Text style={{ fontSize: 14, color: "#374151" }}>
                ✓ See who liked you
              </Text>
              <Text style={{ fontSize: 14, color: "#374151" }}>
                ✓ Priority support
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => upgradeMutation.mutate()}
              disabled={upgradeMutation.isPending}
              style={{
                backgroundColor: "#FF4458",
                paddingVertical: 14,
                borderRadius: 12,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>
                {upgradeMutation.isPending ? "Upgrading..." : "Upgrade Now"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {isPremium && (
          <View
            style={{
              marginHorizontal: 20,
              backgroundColor: "#FFF7ED",
              borderRadius: 16,
              padding: 20,
              marginBottom: 20,
              borderWidth: 2,
              borderColor: "#FFD700",
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
            >
              <Crown size={24} color="#FFD700" />
              <Text
                style={{ fontSize: 18, fontWeight: "bold", color: "#1F2937" }}
              >
                Premium Member
              </Text>
            </View>
            <Text style={{ fontSize: 14, color: "#6B7280", marginTop: 8 }}>
              You have unlimited swipes and access to all premium features
            </Text>
          </View>
        )}

        {/* Settings */}
        <View style={{ marginHorizontal: 20, gap: 12 }}>
          <TouchableOpacity
            onPress={handleSignOut}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              backgroundColor: "#F9FAFB",
              padding: 16,
              borderRadius: 12,
            }}
          >
            <LogOut size={20} color="#EF4444" />
            <Text style={{ fontSize: 16, fontWeight: "600", color: "#EF4444" }}>
              Sign Out
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
