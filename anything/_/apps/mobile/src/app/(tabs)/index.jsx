import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Heart, X, Volume2, Crown } from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/utils/auth/useAuth";
import CubePhotoViewer from "@/components/CubePhotoViewer";
import { useAudioPlayer } from "expo-audio";
import { useRouter } from "expo-router";

export default function DiscoverScreen() {
  const insets = useSafeAreaInsets();
  const { auth, isReady } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [audioPlayer, setAudioPlayer] = useState(null);

  // Fetch current profile
  const { data: profileData, isLoading: profileLoading } = useQuery({
    queryKey: ["discovery"],
    queryFn: async () => {
      const response = await fetch("/api/discovery");
      if (!response.ok) {
        const data = await response.json();
        if (data.limitReached) {
          throw new Error("LIMIT_REACHED");
        }
        throw new Error("Failed to fetch profile");
      }
      return response.json();
    },
    enabled: isReady && !!auth,
  });

  // Fetch subscription status
  const { data: subscriptionData } = useQuery({
    queryKey: ["subscription"],
    queryFn: async () => {
      const response = await fetch("/api/subscription/status");
      if (!response.ok) throw new Error("Failed to fetch subscription");
      return response.json();
    },
    enabled: isReady && !!auth,
  });

  const profile = profileData?.profile;

  // Like mutation
  const likeMutation = useMutation({
    mutationFn: async (toUserId) => {
      const response = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to_user_id: toUserId }),
      });
      if (!response.ok) throw new Error("Failed to like");
      return response.json();
    },
    onSuccess: (data) => {
      if (data.isMatch) {
        Alert.alert("It's a Match! 💕", "You both liked each other!");
      }
      queryClient.invalidateQueries({ queryKey: ["discovery"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
    },
    onError: () => {
      Alert.alert("Error", "Failed to like profile");
    },
  });

  // Pass mutation
  const passMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/likes", {
        method: "PUT",
      });
      if (!response.ok) throw new Error("Failed to pass");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["discovery"] });
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
    },
    onError: () => {
      Alert.alert("Error", "Failed to pass profile");
    },
  });

  const handleLike = useCallback(() => {
    if (profile) {
      likeMutation.mutate(profile.user_id);
    }
  }, [profile, likeMutation]);

  const handlePass = useCallback(() => {
    passMutation.mutate();
  }, [passMutation]);

  const handlePlayAudio = useCallback(() => {
    if (profile?.audio_intro) {
      if (audioPlayer) {
        audioPlayer.pause();
        audioPlayer.remove();
      }
      const player = useAudioPlayer(profile.audio_intro);
      setAudioPlayer(player);
      player.play();
    }
  }, [profile, audioPlayer]);

  useEffect(() => {
    return () => {
      if (audioPlayer) {
        audioPlayer.pause();
        audioPlayer.remove();
      }
    };
  }, [audioPlayer]);

  // Check if user has profile
  useEffect(() => {
    if (isReady && auth) {
      const checkProfile = async () => {
        const response = await fetch("/api/profile");
        if (response.ok) {
          const data = await response.json();
          if (!data.profile) {
            router.replace("/profile-setup");
          }
        }
      };
      checkProfile();
    }
  }, [isReady, auth, router]);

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

  if (profileData?.limitReached) {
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
          <Crown size={64} color="#FFD700" />
          <Text
            style={{
              fontSize: 24,
              fontWeight: "bold",
              marginTop: 20,
              textAlign: "center",
            }}
          >
            Daily Limit Reached
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: "#6B7280",
              marginTop: 12,
              textAlign: "center",
            }}
          >
            You've used all 20 swipes for today. Upgrade to Premium for
            unlimited swipes!
          </Text>
          {subscriptionData && (
            <Text style={{ fontSize: 14, color: "#9CA3AF", marginTop: 8 }}>
              Swipes remaining: {subscriptionData.swipes_remaining || 0}
            </Text>
          )}
          <TouchableOpacity
            onPress={() => router.push("/profile")}
            style={{
              backgroundColor: "#FF4458",
              paddingHorizontal: 32,
              paddingVertical: 16,
              borderRadius: 12,
              marginTop: 24,
            }}
          >
            <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>
              Upgrade to Premium
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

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
          <Heart size={64} color="#FF4458" />
          <Text
            style={{
              fontSize: 24,
              fontWeight: "bold",
              marginTop: 20,
              textAlign: "center",
            }}
          >
            No More Profiles
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: "#6B7280",
              marginTop: 12,
              textAlign: "center",
            }}
          >
            Check back later for new people!
          </Text>
        </View>
      </View>
    );
  }

  const photos = [
    profile.photo_1,
    profile.photo_2,
    profile.photo_3,
    profile.photo_4,
  ].filter(Boolean);

  return (
    <View style={{ flex: 1, backgroundColor: "#fff", paddingTop: insets.top }}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={{ paddingHorizontal: 20, paddingVertical: 16 }}>
        <Text style={{ fontSize: 28, fontWeight: "bold", color: "#FF4458" }}>
          Owami
        </Text>
        {subscriptionData && !subscriptionData.is_premium && (
          <Text style={{ fontSize: 12, color: "#9CA3AF", marginTop: 4 }}>
            {subscriptionData.swipes_remaining} swipes left today
          </Text>
        )}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 3D Cube Photo Viewer */}
        <View style={{ alignItems: "center", marginTop: 20 }}>
          <CubePhotoViewer photos={photos} />
          <Text style={{ fontSize: 12, color: "#9CA3AF", marginTop: 12 }}>
            Swipe left or right to rotate
          </Text>
        </View>

        {/* Profile Info */}
        <View style={{ paddingHorizontal: 20, marginTop: 32 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text
              style={{ fontSize: 32, fontWeight: "bold", color: "#1F2937" }}
            >
              {profile.name}
            </Text>
            <Text style={{ fontSize: 28, color: "#6B7280" }}>
              {profile.age}
            </Text>
          </View>

          <Text style={{ fontSize: 16, color: "#6B7280", marginTop: 4 }}>
            {profile.city}
          </Text>

          {profile.bio && (
            <Text
              style={{
                fontSize: 16,
                color: "#374151",
                marginTop: 16,
                lineHeight: 24,
              }}
            >
              {profile.bio}
            </Text>
          )}

          {profile.audio_intro && (
            <TouchableOpacity
              onPress={handlePlayAudio}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                backgroundColor: "#F3F4F6",
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderRadius: 12,
                marginTop: 16,
              }}
            >
              <Volume2 size={20} color="#FF4458" />
              <Text
                style={{ fontSize: 14, fontWeight: "600", color: "#1F2937" }}
              >
                Play Voice Intro
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View
        style={{
          position: "absolute",
          bottom: insets.bottom + 20,
          left: 0,
          right: 0,
          flexDirection: "row",
          justifyContent: "center",
          gap: 24,
          paddingHorizontal: 20,
        }}
      >
        <TouchableOpacity
          onPress={handlePass}
          disabled={passMutation.isPending}
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: "#fff",
            justifyContent: "center",
            alignItems: "center",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 4,
          }}
        >
          <X size={32} color="#6B7280" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleLike}
          disabled={likeMutation.isPending}
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: "#FF4458",
            justifyContent: "center",
            alignItems: "center",
            shadowColor: "#FF4458",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 12,
            elevation: 6,
          }}
        >
          <Heart size={36} color="#fff" fill="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}
