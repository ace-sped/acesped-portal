"use client";

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  PenLine,
  Phone,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import CenterLeaderLayout from '../components/CenterLeaderLayout';

interface UserData {
  id: string;
  email: string;
  firstname?: string;
  surname?: string;
  phoneNumber?: string;
  avatar?: string | null;
  signature?: string | null;
  role: string;
}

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

export default function CenterLeaderProfilePage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [phoneNumber, setPhoneNumber] = useState('');
  const [updatingPhone, setUpdatingPhone] = useState(false);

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

  const [signaturePreview, setSignaturePreview] = useState('');
  const [updatingSignature, setUpdatingSignature] = useState(false);
  const [showSignatureSave, setShowSignatureSave] = useState(false);

  useEffect(() => {
    void fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.user) {
          setUser(data.user);
          setPhoneNumber(data.user.phoneNumber || '');
        }
      }
    } catch (error) {
      console.error('Failed to fetch user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const handleUpdatePhone = async (event: React.FormEvent) => {
    event.preventDefault();
    setUpdatingPhone(true);
    try {
      const response = await fetch('/api/user/update-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber }),
      });
      const data = await response.json();
      if (data.success) {
        setUser(data.user);
        showMessage('success', 'Phone number updated successfully!');
      } else {
        showMessage('error', data.message || 'Failed to update phone number');
      }
    } catch {
      showMessage('error', 'An error occurred. Please try again.');
    } finally {
      setUpdatingPhone(false);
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
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        showMessage('error', data.message || 'Failed to change password');
      }
    } catch {
      showMessage('error', 'An error occurred. Please try again.');
    } finally {
      setUpdatingPassword(false);
    }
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
      showMessage('error', error instanceof Error ? error.message : 'Failed to upload profile photo');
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

  const handleSignatureChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showMessage('error', 'Signature image must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setSignaturePreview(reader.result as string);
      setShowSignatureSave(true);
    };
    reader.readAsDataURL(file);

    setUpdatingSignature(true);
    try {
      const path = await uploadImageToCloudinary(file, 'users/signatures');
      setSignaturePreview(path);
      setShowSignatureSave(true);
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to upload signature');
      setSignaturePreview('');
      setShowSignatureSave(false);
    } finally {
      setUpdatingSignature(false);
    }
  };

  const handleSaveSignature = async () => {
    setUpdatingSignature(true);
    try {
      const response = await fetch('/api/user/update-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signature: signaturePreview }),
      });
      const data = await response.json();
      if (data.success) {
        setUser(data.user);
        setSignaturePreview('');
        setShowSignatureSave(false);
        showMessage('success', 'Signature saved successfully!');
      } else {
        showMessage('error', data.message || 'Failed to save signature');
      }
    } catch {
      showMessage('error', 'An error occurred. Please try again.');
    } finally {
      setUpdatingSignature(false);
    }
  };

  const handleRemoveSignature = async () => {
    setUpdatingSignature(true);
    try {
      const response = await fetch('/api/user/update-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signature: null }),
      });
      const data = await response.json();
      if (data.success) {
        setUser(data.user);
        setSignaturePreview('');
        setShowSignatureSave(false);
        showMessage('success', 'Signature removed');
      } else {
        showMessage('error', data.message || 'Failed to remove signature');
      }
    } catch {
      showMessage('error', 'An error occurred. Please try again.');
    } finally {
      setUpdatingSignature(false);
    }
  };

  const displayAvatar = avatarPreview || user?.avatar || '';
  const displaySignature = signaturePreview || user?.signature || '';

  if (loading) {
    return (
      <CenterLeaderLayout>
        <div className="flex min-h-[50vh] items-center justify-center">
          <PageLoader />
        </div>
      </CenterLeaderLayout>
    );
  }

  return (
    <CenterLeaderLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Profile Settings</h1>
          <p className="mt-1 text-sm text-gray-500">
            Update your photo, contact details, password, and official signature
          </p>
        </div>

        {message && (
          <div
            className={`flex items-center rounded-xl px-4 py-3 text-sm ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-800'
            }`}
          >
            {message.type === 'success' ? (
              <Check className="mr-2 h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="mr-2 h-5 w-5 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-1">
            <section className="rounded-2xl border border-[#e5f3ea] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <div className="text-center">
                <div className="relative mb-4 inline-block">
                  <div className="relative mx-auto h-32 w-32 overflow-hidden rounded-full border-4 border-white shadow-lg ring-1 ring-emerald-100">
                    {displayAvatar ? (
                      <img src={displayAvatar} alt="Profile" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-green-800 to-emerald-600 text-4xl font-bold text-white">
                        {user?.firstname?.[0]}
                        {user?.surname?.[0]}
                      </div>
                    )}
                    {updatingAvatar && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <PageLoader />
                      </div>
                    )}
                  </div>
                  <label
                    htmlFor="center-leader-avatar-upload"
                    className="absolute bottom-1 right-1 cursor-pointer rounded-full bg-emerald-600 p-2.5 text-white shadow-md transition-colors hover:bg-emerald-700"
                    title="Change profile photo"
                  >
                    <Camera className="h-4 w-4" />
                    <input
                      id="center-leader-avatar-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </label>
                </div>

                {showAvatarSave && (
                  <div className="mb-4 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSaveAvatar()}
                      disabled={updatingAvatar}
                      className="inline-flex items-center rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {updatingAvatar ? (
                        <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="mr-1 h-3.5 w-3.5" />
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
                      className="inline-flex items-center rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      Cancel
                    </button>
                  </div>
                )}

                <h2 className="text-xl font-bold text-gray-900">
                  {user?.firstname} {user?.surname}
                </h2>
                <p className="mt-1 text-sm text-emerald-700">
                  {user?.role?.replace(/_/g, ' ')}
                </p>
                <div className="mt-3 flex items-center justify-center gap-2 text-sm text-gray-500">
                  <Mail className="h-4 w-4" />
                  <span className="truncate">{user?.email}</span>
                </div>
                {user?.phoneNumber ? (
                  <div className="mt-1.5 flex items-center justify-center gap-2 text-sm text-gray-500">
                    <Phone className="h-4 w-4" />
                    <span>{user.phoneNumber}</span>
                  </div>
                ) : null}
              </div>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-2xl border border-[#e5f3ea] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2.5">
                  <PenLine className="h-5 w-5 text-emerald-700" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Official signature</h2>
                  <p className="text-sm text-gray-500">
                    Used on recommendations, support letters, and statements of results
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-dashed border-emerald-200 bg-[#f3faf6] p-4">
                <div className="flex min-h-36 items-center justify-center rounded-lg bg-white ring-1 ring-emerald-100">
                  {displaySignature ? (
                    <img
                      src={displaySignature}
                      alt="Signature preview"
                      className="max-h-40 max-w-full object-contain p-4"
                    />
                  ) : (
                    <div className="px-6 py-10 text-center">
                      <Upload className="mx-auto h-8 w-8 text-emerald-400" />
                      <p className="mt-2 text-sm font-medium text-gray-700">No signature uploaded</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Recommended: transparent PNG on a white background
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="center-leader-signature-upload"
                    className="inline-flex cursor-pointer items-center rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    {updatingSignature ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="mr-2 h-4 w-4" />
                    )}
                    {displaySignature ? 'Replace signature' : 'Upload signature'}
                    <input
                      id="center-leader-signature-upload"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleSignatureChange}
                      className="hidden"
                    />
                  </label>

                  {showSignatureSave && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleSaveSignature()}
                        disabled={updatingSignature}
                        className="inline-flex items-center rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60"
                      >
                        <Save className="mr-2 h-4 w-4" />
                        Save signature
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSignaturePreview('');
                          setShowSignatureSave(false);
                        }}
                        disabled={updatingSignature}
                        className="inline-flex items-center rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  {user?.signature && !showSignatureSave && (
                    <button
                      type="button"
                      onClick={() => void handleRemoveSignature()}
                      disabled={updatingSignature}
                      className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-[#e5f3ea] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2.5">
                  <Phone className="h-5 w-5 text-emerald-700" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Phone number</h2>
                  <p className="text-sm text-gray-500">Keep your contact information up to date</p>
                </div>
              </div>

              <form onSubmit={handleUpdatePhone} className="space-y-4">
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  placeholder="+234 XXX XXX XXXX"
                  className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                />
                <button
                  type="submit"
                  disabled={updatingPhone}
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {updatingPhone ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Update phone
                    </>
                  )}
                </button>
              </form>
            </section>

            <section className="rounded-2xl border border-[#e5f3ea] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-rose-50 p-2.5">
                  <Lock className="h-5 w-5 text-rose-600" />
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
                          setPasswordData({ ...passwordData, [field]: event.target.value })
                        }
                        minLength={field === 'currentPassword' ? undefined : 8}
                        required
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
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPasswords[visibilityKey] ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {field === 'newPassword' ? (
                      <p className="mt-1 text-xs text-gray-500">Must be at least 8 characters</p>
                    ) : null}
                  </div>
                ))}

                <button
                  type="submit"
                  disabled={updatingPassword}
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-rose-600 px-5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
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
          </div>
        </div>
      </div>
    </CenterLeaderLayout>
  );
}
