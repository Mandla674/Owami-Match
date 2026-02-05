import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { MessageCircle, Heart } from "lucide-react-native";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/utils/auth/useAuth";
import { useRouter } from "expo-router";
import { Image } from "expo-image";

export default function MatchesScreen() {
  const insets = useSafeAreaInsets();
  const { auth, isReady } = useAuth();
  const router = useRouter();

  const { data: matchesData, isLoading } = useQuery({
    queryKey: ["matches"],
    queryFn: async () => {
      const response = await fetch("/api/matches");
      if (!response.ok) throw new Error("Failed to fetch matches");
      return response.json();
    },
    enabled: isReady && !!auth,
  });

  const matches = matchesData?.matches || [];

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const renderMatch = ({ item }) => (
    <TouchableOpacity
      onPress={() => router.push(`/chat/${item.match_id}`)}
      style={{
        flexDirection: "row",
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#F3F4F6",
        backgroundColor: "#fff",
      }}
    >
      <Image
        source={{ uri: item.photo_1 || "https://via.placeholder.com/60" }}
        style={{ width: 60, height: 60, borderRadius: 30 }}
        contentFit="cover"
      />

      <View style={{ flex: 1, marginLeft: 16, justifyContent: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 18, fontWeight: "600", color: "#1F2937" }}>
            {item.name}
          </Text>
          <Text style={{ fontSize: 14, color: "#9CA3AF" }}>{item.age}</Text>
        </View>

        {item.last_message ? (
          <Text
            style={{ fontSize: 14, color: "#6B7280", marginTop: 4 }}
            numberOfLines={1}
          >
            {item.last_message}
          </Text>
        ) : (
          <Text
            style={{
              fontSize: 14,
              color: "#9CA3AF",
              marginTop: 4,
              fontStyle: "italic",
            }}
          >
            Say hi! 👋
          </Text>
        )}
      </View>

      <View style={{ justifyContent: "center", alignItems: "flex-end" }}>
        <Text style={{ fontSize: 12, color: "#9CA3AF" }}>
          {formatDate(item.last_message_at || item.matched_at)}
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (!isReady || isLoading) {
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

  return (
    <View style={{ flex: 1, backgroundColor: "#fff", paddingTop: insets.top }}>
      <StatusBar style="dark" />

      {/* Header */}
      <View
        style={{
          paddingHorizontal: 20,
          paddingVertical: 16,
          borderBottomWidth: 1,
          borderBottomColor: "#F3F4F6",
        }}
      >
        <Text style={{ fontSize: 28, fontWeight: "bold", color: "#1F2937" }}>
          Matches
        </Text>
        <Text style={{ fontSize: 14, color: "#6B7280", marginTop: 4 }}>
          {matches.length} {matches.length === 1 ? "match" : "matches"}
        </Text>
      </View>

      {matches.length === 0 ? (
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
            No Matches Yet
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: "#6B7280",
              marginTop: 12,
              textAlign: "center",
            }}
          >
            Keep swiping to find your perfect match!
          </Text>
        </View>
      ) : (
        <FlatList
          data={matches}
          renderItem={renderMatch}
          keyExtractor={(item) => item.match_id.toString()}
          contentContainerStyle={{ paddingBottom: insets.bottom }}
        />
      )}
    </View>
  );
}
