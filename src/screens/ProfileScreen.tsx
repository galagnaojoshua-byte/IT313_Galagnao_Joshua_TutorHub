import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useQueryClient } from '@tanstack/react-query';

import { FormField } from '@/components/FormField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { StatusView } from '@/components/StatusView';
import { useAuth } from '@/context/AuthContext';
import { queryKeys, useProfileQuery } from '@/hooks/useTutorHubData';
import {
  AVATAR_MAX_BYTES,
  removeAvatar,
  updateProfile,
  uploadAvatar,
} from '@/lib/api';
import type { ProfileRow } from '@/types/database';
import { describeDataError } from '@/utils/errors';
import { cardShadow, colors, radius, spacing, typography } from '@/utils/theme';

async function openSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    Alert.alert('Cannot open settings', 'Open your phone settings and allow access.');
  }
}

export function ProfileScreen() {
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const profileQuery = useProfileQuery();
  const profile = profileQuery.data;

  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isPhotoSheetOpen, setIsPhotoSheetOpen] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isPhotoBusy = isUploading || isRemoving;

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '');
      setBio(profile.bio ?? '');
    }
  }, [profile]);

  // A new remote URL must be allowed to load again after a failed attempt.
  useEffect(() => {
    setImageFailed(false);
  }, [profile?.avatar_url]);

  const saveProfile = useCallback(async () => {
    if (!user) {
      return;
    }
    if (fullName.trim().length < 3) {
      setErrorMessage('Full name must be at least 3 characters.');
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setMessage(null);
    try {
      const updated = await updateProfile(user.id, { fullName, bio });
      queryClient.setQueryData(queryKeys.profile(user.id), updated);
      setIsEditing(false);
      setMessage('Profile saved.');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Cannot save the profile.',
      );
    } finally {
      setIsSaving(false);
    }
  }, [user, fullName, bio, queryClient]);

  const uploadPhoto = useCallback(
    async (asset: ImagePicker.ImagePickerAsset) => {
      if (!user) {
        return;
      }
      if (typeof asset.base64 !== 'string' || asset.base64.length === 0) {
        setErrorMessage('Cannot read this photo. Choose another one.');
        return;
      }
      if (typeof asset.fileSize === 'number' && asset.fileSize > AVATAR_MAX_BYTES) {
        setErrorMessage('The image is larger than 5 MB. Choose a smaller photo.');
        return;
      }

      setPreviewUri(asset.uri);
      setIsUploading(true);
      setErrorMessage(null);
      setMessage(null);
      try {
        const updated: ProfileRow = await uploadAvatar(user.id, {
          base64: asset.base64,
          mimeType: asset.mimeType ?? null,
          fileName: asset.fileName ?? null,
        });
        queryClient.setQueryData(queryKeys.profile(user.id), updated);
        setPreviewUri(null);
        setImageFailed(false);
        setMessage('Profile photo updated.');
      } catch (error) {
        setPreviewUri(null);
        setErrorMessage(
          error instanceof Error ? error.message : 'Photo upload failed.',
        );
      } finally {
        setIsUploading(false);
      }
    },
    [user, queryClient],
  );

  const takePhoto = useCallback(async () => {
    setIsPhotoSheetOpen(false);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Camera not allowed',
        permission.canAskAgain
          ? 'Allow camera access to take a profile photo.'
          : 'Camera access is blocked. Open settings to allow it.',
        [
          { text: 'OK', style: 'cancel' },
          ...(permission.canAskAgain
            ? []
            : [{ text: 'Open settings', onPress: () => void openSettings() }]),
        ],
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets.length > 0) {
      await uploadPhoto(result.assets[0]);
    }
  }, [uploadPhoto]);

  const chooseFromGallery = useCallback(async () => {
    setIsPhotoSheetOpen(false);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Photos not allowed',
        permission.canAskAgain
          ? 'Allow photo access to choose a profile picture.'
          : 'Photo access is blocked. Open settings to allow it.',
        [
          { text: 'OK', style: 'cancel' },
          ...(permission.canAskAgain
            ? []
            : [{ text: 'Open settings', onPress: () => void openSettings() }]),
        ],
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets.length > 0) {
      await uploadPhoto(result.assets[0]);
    }
  }, [uploadPhoto]);

  const deletePhoto = useCallback(async () => {
    if (!user) {
      return;
    }
    setIsRemoving(true);
    setErrorMessage(null);
    setMessage(null);
    try {
      const updated = await removeAvatar(user.id);
      queryClient.setQueryData(queryKeys.profile(user.id), updated);
      setPreviewUri(null);
      setImageFailed(false);
      setMessage('Profile photo removed.');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Cannot remove the photo.',
      );
    } finally {
      setIsRemoving(false);
    }
  }, [user, queryClient]);

  const confirmDeletePhoto = useCallback(() => {
    setIsPhotoSheetOpen(false);
    Alert.alert(
      'Remove profile photo?',
      'Your photo will be deleted and your initials will show again.',
      [
        { text: 'Keep photo', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => void deletePhoto() },
      ],
    );
  }, [deletePhoto]);

  const choosePhoto = useCallback(() => {
    if (isPhotoBusy) {
      return;
    }
    setIsPhotoSheetOpen(true);
  }, [isPhotoBusy]);

  const handleLogout = useCallback(() => {
    Alert.alert('Log out?', 'You will return to the login screen.', [
      { text: 'Stay', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
          } catch (error) {
            Alert.alert(
              'Logout failed',
              error instanceof Error ? error.message : 'Please try again.',
            );
          }
        },
      },
    ]);
  }, [signOut]);

  const initials = (profile?.full_name ?? 'TutorHub Student')
    .split(' ')
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  const avatarSource = previewUri ?? profile?.avatar_url ?? null;
  const showInitials = avatarSource === null || imageFailed;
  const hasPhoto = Boolean(profile?.avatar_url);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.subtitle}>USTP Villanueva Campus</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={profileQuery.isRefetching}
            onRefresh={() => void profileQuery.refetch()}
            tintColor={colors.navy}
          />
        }
      >
        {profileQuery.isLoading ? (
          <ActivityIndicator color={colors.navy} style={styles.loading} />
        ) : null}

        {profileQuery.isError ? (
          <View style={styles.card}>
            <StatusView
              icon="📡"
              title="Cannot load your profile"
              message={describeDataError(profileQuery.error)}
            />
            <PrimaryButton
              title="Try again"
              onPress={() => void profileQuery.refetch()}
            />
          </View>
        ) : null}

        {!profileQuery.isLoading && !profileQuery.isError ? (
          <>
            <View style={styles.profileCard}>
              <View style={styles.avatarWrapper}>
                {showInitials ? (
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{initials || 'TH'}</Text>
                  </View>
                ) : (
                  <Image
                    key={avatarSource ?? 'avatar'}
                    source={{ uri: avatarSource as string }}
                    style={styles.avatarImage}
                    resizeMode="cover"
                    onError={() => setImageFailed(true)}
                  />
                )}
                {isPhotoBusy ? (
                  <View style={styles.avatarOverlay}>
                    <ActivityIndicator color={colors.textOnDark} />
                  </View>
                ) : null}
              </View>

              <PrimaryButton
                title={isUploading ? 'Uploading photo...' : 'Change photo'}
                variant="secondary"
                disabled={isPhotoBusy}
                onPress={choosePhoto}
              />

              <Text style={styles.name}>{profile?.full_name ?? 'TutorHub Student'}</Text>
              <Text style={styles.email}>{profile?.email ?? user?.email ?? ''}</Text>
            </View>

            {message ? (
              <View style={styles.successBox}>
                <Text style={styles.successText}>{message}</Text>
              </View>
            ) : null}

            {errorMessage ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.sectionTitle}>About you</Text>
                <Ionicons
                  name={isEditing ? 'close' : 'create-outline'}
                  size={20}
                  color={colors.accent}
                  onPress={() => {
                    setErrorMessage(null);
                    setMessage(null);
                    if (isEditing && profile) {
                      setFullName(profile.full_name ?? '');
                      setBio(profile.bio ?? '');
                    }
                    setIsEditing(!isEditing);
                  }}
                />
              </View>

              {isEditing ? (
                <>
                  <FormField
                    label="Full name"
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Your full name"
                    autoCapitalize="words"
                  />
                  <FormField
                    label="Bio"
                    value={bio}
                    onChangeText={setBio}
                    placeholder="Tell tutors about your course and goals"
                    multiline
                    maxLength={240}
                  />
                  <PrimaryButton
                    title="Save profile"
                    onPress={() => void saveProfile()}
                    loading={isSaving}
                    disabled={isSaving}
                  />
                </>
              ) : (
                <>
                  <Text style={styles.bioLabel}>Bio</Text>
                  <Text style={styles.bio}>
                    {profile?.bio && profile.bio.length > 0
                      ? profile.bio
                      : 'No bio yet. Tap the pencil to add one.'}
                  </Text>
                </>
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Account</Text>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Campus</Text>
                <Text style={styles.rowValue}>USTP Villanueva</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Role</Text>
                <Text style={styles.rowValue}>Student</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Version</Text>
                <Text style={styles.rowValue}>2.0.0</Text>
              </View>
            </View>

            <PrimaryButton title="Log out" variant="secondary" onPress={handleLogout} />
          </>
        ) : null}
      </ScrollView>

      <Modal
        visible={isPhotoSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsPhotoSheetOpen(false)}
      >
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setIsPhotoSheetOpen(false)}
        >
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.sheetTitle}>Profile photo</Text>

            <SheetAction
              icon="camera-outline"
              label="Take a Photo"
              onPress={() => void takePhoto()}
            />
            <SheetAction
              icon="images-outline"
              label="Choose from Gallery"
              onPress={() => void chooseFromGallery()}
            />
            {hasPhoto ? (
              <SheetAction
                icon="trash-outline"
                label="Remove Current Photo"
                destructive
                onPress={confirmDeletePhoto}
              />
            ) : null}
            <SheetAction
              icon="close-outline"
              label="Cancel"
              muted
              onPress={() => setIsPhotoSheetOpen(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

interface SheetActionProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  destructive?: boolean;
  muted?: boolean;
}

/** One row of the photo action sheet. */
function SheetAction({ icon, label, onPress, destructive, muted }: SheetActionProps) {
  const color = destructive ? colors.danger : muted ? colors.textMuted : colors.text;
  return (
    <Pressable
      style={({ pressed }) => [styles.sheetRow, pressed ? styles.sheetRowPressed : null]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[styles.sheetRowLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.navy,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textOnDark,
  },
  subtitle: {
    marginTop: 2,
    fontSize: typography.small,
    color: '#B9C8DE',
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  loading: {
    marginTop: spacing.xl,
  },
  profileCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    ...cardShadow,
  },
  avatarWrapper: {
    width: 88,
    height: 88,
    borderRadius: radius.pill,
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: radius.pill,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 88,
    height: 88,
    borderRadius: radius.pill,
  },
  avatarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(15, 39, 72, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textOnDark,
  },
  name: {
    marginTop: spacing.lg,
    fontSize: typography.subtitle,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  email: {
    marginTop: 2,
    fontSize: 13,
    color: colors.textMuted,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  bioLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  bio: {
    marginTop: spacing.xs,
    fontSize: 13,
    lineHeight: 20,
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  rowValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  successBox: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  successText: {
    fontSize: 13,
    color: colors.success,
  },
  errorBox: {
    backgroundColor: '#FDECEA',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorText: {
    fontSize: 13,
    color: colors.danger,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 39, 72, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  sheetTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sheetRowPressed: {
    opacity: 0.6,
  },
  sheetRowLabel: {
    marginLeft: spacing.md,
    fontSize: 15,
    fontWeight: '600',
  },
});
