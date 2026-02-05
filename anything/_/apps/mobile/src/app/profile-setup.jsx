import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Camera, Mic, X } from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/utils/auth/useAuth";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import useUpload from "@/utils/useUpload";
import * as ImagePicker from "expo-image-picker";
import {
  useAudioRecorder,
  RecordingPresets,
  requestRecordingPermissionsAsync,
} from "expo-audio";

export default function ProfileSetupScreen() {
  const insets = useSafeAreaInsets();
  const { auth, isReady } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { upload } = useUpload();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [photos, setPhotos] = useState([null, null, null, null]);
  const [audioIntro, setAudioIntro] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Fetch existing profile
  const { data: profileData, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const response = await fetch("/api/profile");
      if (!response.ok) throw new Error("Failed to fetch profile");
      return response.json();
    },
    enabled: isReady && !!auth,
  });

  // Populate form with existing data
  useEffect(() => {
    if (profileData?.profile) {
      const p = profileData.profile;
      setName(p.name || "");
      setAge(p.age?.toString() || "");
      setCity(p.city || "");
      setBio(p.bio || "");
      setPhotos([p.photo_1, p.photo_2, p.photo_3, p.photo_4]);
      setAudioIntro(p.audio_intro);
    }
  }, [profileData]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to save profile");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      Alert.alert("Success", "Profile saved!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    },
    onError: () => {
      Alert.alert("Error", "Failed to save profile");
    },
  });

  const handlePickImage = async (index) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setUploading(true);
      try {
        const uploadedUrl = await upload(result.assets[0].uri);
        const newPhotos = [...photos];
        newPhotos[index] = uploadedUrl;
        setPhotos(newPhotos);
      } catch (error) {
        Alert.alert("Error", "Failed to upload photo");
      } finally {
        setUploading(false);
      }
    }
  };

  const handleRemovePhoto = (index) => {
    const newPhotos = [...photos];
    newPhotos[index] = null;
    setPhotos(newPhotos);
  };

  const handleRecordAudio = async () => {
    if (isRecording) {
      // Stop recording
      await recorder.stop();
      setIsRecording(false);

      if (recorder.uri) {
        setUploading(true);
        try {
          const uploadedUrl = await upload(recorder.uri);
          setAudioIntro(uploadedUrl);
        } catch (error) {
          Alert.alert("Error", "Failed to upload audio");
        } finally {
          setUploading(false);
        }
      }
    } else {
      // Start recording
      const { granted } = await requestRecordingPermissionsAsync();
      if (!granted) {
        Alert.alert(
          "Permission Required",
          "Microphone access is needed for recording",
        );
        return;
      }

      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsRecording(true);
    }
  };

  const handleSave = () => {
    if (!name || !age || !city) {
      Alert.alert("Error", "Please fill in name, age, and city");
      return;
    }

    const ageNum = parseInt(age);
    if (isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
      Alert.alert("Error", "Please enter a valid age (18-100)");
      return;
    }

    saveMutation.mutate({
      name,
      age: ageNum,
      city,
      bio,
      photo_1: photos[0],
      photo_2: photos[1],
      photo_3: photos[2],
      photo_4: photos[3],
      audio_intro: audioIntro,
    });
  };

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

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View
          style={{
            paddingHorizontal: 20,
            paddingVertical: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ fontSize: 28, fontWeight: "bold", color: "#1F2937" }}>
            {profileData?.profile ? "Edit Profile" : "Set Up Profile"}
          </Text>
          <TouchableOpacity onPress={() => router.back()}>
            <X size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <View style={{ paddingHorizontal: 20, gap: 20 }}>
          {/* Photos */}
          <View>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                color: "#1F2937",
                marginBottom: 12,
              }}
            >
              Photos (up to 4)
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {photos.map((photo, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => handlePickImage(index)}
                  style={{
                    width: "47%",
                    aspectRatio: 1,
                    backgroundColor: "#F3F4F6",
                    borderRadius: 12,
                    justifyContent: "center",
                    alignItems: "center",
                    overflow: "hidden",
                  }}
                >
                  {photo ? (
                    <>
                      <Image
                        source={{ uri: photo }}
                        style={{ width: "100%", height: "100%" }}
                        contentFit="cover"
                      />
                      <TouchableOpacity
                        onPress={() => handleRemovePhoto(index)}
                        style={{
                          position: "absolute",
                          top: 8,
                          right: 8,
                          width: 28,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: "rgba(0,0,0,0.6)",
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <X size={16} color="#fff" />
                      </TouchableOpacity>
                    </>
                  ) : (
                    <Camera size={32} color="#9CA3AF" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Basic Info */}
          <View>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "600",
                color: "#374151",
                marginBottom: 8,
              }}
            >
              Name *
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Enter your name"
              style={{
                backgroundColor: "#F9FAFB",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: "#1F2937",
              }}
            />
          </View>

          <View>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "600",
                color: "#374151",
                marginBottom: 8,
              }}
            >
              Age *
            </Text>
            <TextInput
              value={age}
              onChangeText={setAge}
              placeholder="Enter your age"
              keyboardType="number-pad"
              style={{
                backgroundColor: "#F9FAFB",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: "#1F2937",
              }}
            />
          </View>

          <View>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "600",
                color: "#374151",
                marginBottom: 8,
              }}
            >
              City *
            </Text>
            <TextInput
              value={city}
              onChangeText={setCity}
              placeholder="Enter your city"
              style={{
                backgroundColor: "#F9FAFB",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: "#1F2937",
              }}
            />
          </View>

          <View>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "600",
                color: "#374151",
                marginBottom: 8,
              }}
            >
              Bio
            </Text>
            <TextInput
              value={bio}
              onChangeText={setBio}
              placeholder="Tell us about yourself..."
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              style={{
                backgroundColor: "#F9FAFB",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: "#1F2937",
                minHeight: 100,
              }}
            />
          </View>

          {/* Audio Intro */}
          <View>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "600",
                color: "#374151",
                marginBottom: 8,
              }}
            >
              Voice Intro (max 20 seconds)
            </Text>
            <TouchableOpacity
              onPress={handleRecordAudio}
              disabled={uploading}
              style={{
                backgroundColor: isRecording ? "#EF4444" : "#F9FAFB",
                borderRadius: 12,
                paddingVertical: 16,
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Mic size={20} color={isRecording ? "#fff" : "#FF4458"} />
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: isRecording ? "#fff" : "#1F2937",
                }}
              >
                {isRecording
                  ? "Stop Recording"
                  : audioIntro
                    ? "Re-record"
                    : "Record"}
              </Text>
            </TouchableOpacity>
            {audioIntro && !isRecording && (
              <Text
                style={{
                  fontSize: 12,
                  color: "#10B981",
                  marginTop: 8,
                  textAlign: "center",
                }}
              >
                ✓ Voice intro recorded
              </Text>
            )}
          </View>

          {/* Save Button */}
          <TouchableOpacity
            onPress={handleSave}
            disabled={saveMutation.isPending || uploading}
            style={{
              backgroundColor: "#FF4458",
              borderRadius: 12,
              paddingVertical: 16,
              alignItems: "center",
              marginTop: 12,
            }}
          >
            <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>
              {saveMutation.isPending || uploading
                ? "Saving..."
                : "Save Profile"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
