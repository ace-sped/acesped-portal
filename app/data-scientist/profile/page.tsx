'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import RoleLayout from '../../components/shared/RoleLayout';

type ProfileUser = {
  email: string;
  firstname?: string;
  surname?: string;
  role: string;
  avatar?: string | null;
};

async function uploadImageToCloudinary(file: File, folder: string) {
  const sigResponse = await fetch(
    `/api/upload/signature?folder=${encodeURIComponent(folder)}&timestamp=${Math.round(Date.now() / 1000)}`
  );
  const sigData = await sigResponse.json();
  if (!sigData.success) {
    throw new Error(sigData.message || 'Failed to get upload signature');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sigData.apiKey);
  formData.append('timestamp', String(sigData.timestamp));
  formData.append('signature', sigData.signature);
  formData.append('folder', sigData.folder);

  const uploadResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`,
    { method: 'POST', body: formData }
  );
  const data = await uploadResponse.json();
  if (!uploadResponse.ok) {
    throw new Error(data.error?.message || data.message || 'Upload failed');
  }

  let path = data.secure_url as string;
  if (path.includes('res.cloudinary.com')) {
    path = path.replace('/upload/', '/upload/f_auto,q_auto/');
  }
  return path;
}

export default function DataScientistProfilePage() {
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [updatingAvatar, setUpdatingAvatar] = useState(false);
  const [showAvatarSave, setShowAvatarSave] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch('/api/auth/me');
        const data = await response.json();
        if (data.success && data.user) {
          setUser(data.user);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 5000);
  };

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      showMessage('error', 'Image size must be less than 10MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
      setShowAvatarSave(true);
    };
    reader.readAsDataURL(file);

    setUpdatingAvatar(true);
    try {
      const path = await uploadImageToCloudinary(file, 'users/avatars');
      setAvatarPreview(path);
      setShowAvatarSave(true);
    } catch (error) {
      console.error(error);
      showMessage(
        'error',
        error instanceof Error ? error.message : 'Failed to upload profile photo'
      );
      setAvatarPreview('');
      setShowAvatarSave(false);
    } finally {
      setUpdatingAvatar(false);
    }
  };

  const handleSaveAvatar = async () => {
    setUpdatingAvatar(true);
    try {
      const response = await fetch('/api/user/update-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar: avatarPreview }),
      });
      const data = await response.json();
      if (data.success) {
        setUser(data.user);
        setAvatarPreview('');
        setShowAvatarSave(false);
        showMessage('success', 'Profile photo updated successfully!');
      } else {
        showMessage('error', data.message || 'Failed to update profile photo');
      }
    } catch {
      showMessage('error', 'An error occurred. Please try again.');
    } finally {
      setUpdatingAvatar(false);
    }
  };

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setUpdatingPassword(true);
    try {
      const response = await fetch('/api/user/change-password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(passwordData),
      });
      const data = await response.json();
      if (data.success) {
        showMessage('success', 'Password changed successfully!');
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      } else {
        showMessage('error', data.message || 'Failed to change password');
      }
    } catch {
      showMessage('error', 'An error occurred. Please try again.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const displayName =
    user?.firstname && user?.surname
      ? `${user.firstname} ${user.surname}`
      : user?.firstname || user?.email || 'Data Scientist';

  const displayAvatar = avatarPreview || user?.avatar || '';

  return (
    <RoleLayout
      rolePath="data-scientist"
      roleDisplayName="Data Scientist"
      roleColor="teal"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
          <p className="mt-1 text-sm text-gray-500">
            Update your photo, account details, and password
          </p>
        </div>

        {message ? (
          <div
            className={`flex items-center rounded-xl px-4 py-3 text-sm ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-800'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="mr-2 h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="mr-2 h-5 w-5 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        ) : null}

        {loading ? (
          <div className="flex min-h-[200px] items-center justify-center rounded-2xl border border-[#e5f3ea] bg-white">
            <PageLoader />
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-[#e5f3ea] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                <div className="relative shrink-0">
                  <div className="relative h-24 w-24 overflow-hidden rounded-full ring-2 ring-emerald-50">
                    {displayAvatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={displayAvatar}
                        alt={displayName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-emerald-100 text-emerald-800">
                        <User className="h-8 w-8" />
                      </div>
                    )}
                    {updatingAvatar ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <PageLoader />
                      </div>
                    ) : null}
                  </div>
                  <label
                    htmlFor="ds-avatar-upload"
                    className="absolute right-0 bottom-0 cursor-pointer rounded-full bg-emerald-700 p-2 text-white shadow-md transition-colors hover:bg-emerald-800"
                    title="Change profile photo"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <input
                      id="ds-avatar-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xl font-semibold text-gray-900">{displayName}</p>
                  <p className="mt-1 text-sm text-gray-500">
                    {(user?.role || 'Data_Scientist').replace(/_/g, ' ')}
                  </p>
                  <p className="mt-2 text-xs text-gray-500">
                    Click the camera icon to upload a new photo (max 10MB)
                  </p>

                  {showAvatarSave ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSaveAvatar()}
                        disabled={updatingAvatar}
                        className="inline-flex h-9 items-center rounded-lg bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                      >
                        {updatingAvatar ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        Save photo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarPreview('');
                          setShowAvatarSave(false);
                        }}
                        disabled={updatingAvatar}
                        className="inline-flex h-9 items-center rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Email
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-900">
                    <Mail className="h-3.5 w-3.5 text-gray-400" />
                    {user?.email || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Role
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {(user?.role || 'Data_Scientist').replace(/_/g, ' ')}
                  </p>
                </div>
              </div>
            </div>

            <section className="rounded-2xl border border-[#e5f3ea] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2.5">
                  <Lock className="h-5 w-5 text-emerald-700" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Change password</h2>
                  <p className="text-sm text-gray-500">
                    Use a strong password you do not reuse elsewhere
                  </p>
                </div>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4">
                {(
                  [
                    ['currentPassword', 'Current password', 'current'],
                    ['newPassword', 'New password', 'new'],
                    ['confirmPassword', 'Confirm new password', 'confirm'],
                  ] as const
                ).map(([field, label, visibilityKey]) => (
                  <div key={field}>
                    <label className="mb-1.5 block text-sm font-semibold text-gray-900">
                      {label}
                    </label>
                    <div className="relative">
                      <input
                        type={showPasswords[visibilityKey] ? 'text' : 'password'}
                        value={passwordData[field]}
                        onChange={(event) =>
                          setPasswordData({
                            ...passwordData,
                            [field]: event.target.value,
                          })
                        }
                        minLength={field === 'currentPassword' ? undefined : 8}
                        required
                        autoComplete={
                          field === 'currentPassword'
                            ? 'current-password'
                            : 'new-password'
                        }
                        className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 pr-11 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords({
                            ...showPasswords,
                            [visibilityKey]: !showPasswords[visibilityKey],
                          })
                        }
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        aria-label={
                          showPasswords[visibilityKey] ? 'Hide password' : 'Show password'
                        }
                      >
                        {showPasswords[visibilityKey] ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {field === 'newPassword' ? (
                      <p className="mt-1 text-xs text-gray-500">
                        Must be at least 8 characters
                      </p>
                    ) : null}
                  </div>
                ))}

                <button
                  type="submit"
                  disabled={updatingPassword}
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {updatingPassword ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Lock className="mr-2 h-4 w-4" />
                      Change password
                    </>
                  )}
                </button>
              </form>
            </section>
          </>
        )}
      </div>
    </RoleLayout>
  );
}
