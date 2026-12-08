'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import AmbientBokeh from '@/components/AmbientBokeh';
import Icon from '@/components/Icon';

const PRODUCE_IMAGE =
  'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1400&q=88';
const PRODUCE_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1400&q=88';

const initialForm = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  accountType: 'customer',
  farmName: '',
  location: '',
};

const roleTabs = [
  { value: 'customer', label: 'Customer', desc: 'Shop fresh local products', icon: 'cart' },
  { value: 'farmer', label: 'Farmer', desc: 'Sell your farm harvest', icon: 'farmer' },
];

export default function RegisterPage() {
  const [formData, setFormData] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [photoSrc, setPhotoSrc] = useState(PRODUCE_IMAGE);

  const isFarmer = formData.accountType === 'farmer';

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleRoleSelect = (role) => {
    setFormData((prev) => ({ ...prev, accountType: role }));
    if (role === 'customer' && errors.farmName) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.farmName;
        return next;
      });
    }
  };

  const validate = () => {
    const e = {};

    if (!formData.fullName.trim()) {
      e.fullName = 'Full name is required.';
    } else if (formData.fullName.trim().length < 3) {
      e.fullName = 'Name must be at least 3 characters.';
    }

    if (!formData.email.trim()) {
      e.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      e.email = 'Please enter a valid email address (e.g., name@domain.com).';
    }

    if (!formData.phone.trim()) {
      e.phone = 'Phone number is required.';
    } else if (!/^[6-9]\d{9}$/.test(formData.phone.replace(/[\s-]/g, ''))) {
      e.phone = 'Enter a valid 10-digit mobile number (e.g. 9876543210).';
    }

    if (formData.accountType === 'farmer' && !formData.farmName.trim()) {
      e.farmName = 'Farm or orchard name is required for producers.';
    }

    if (!formData.password) {
      e.password = 'Password is required.';
    } else if (formData.password.length < 8) {
      e.password = 'Password must be at least 8 characters long.';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      e.password =
        'Password must include at least one uppercase letter, one lowercase letter, and one number.';
    }

    if (!formData.confirmPassword) {
      e.confirmPassword = 'Please confirm your password.';
    } else if (formData.confirmPassword !== formData.password) {
      e.confirmPassword = 'Passwords do not match.';
    }

    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        setApiError(data.message || 'Registration failed. Please try again.');
        return;
      }

      setSubmitted(true);
    } catch (err) {
      console.error('Registration submit error:', err);
      setApiError('Unable to connect to the server. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = () => {
    const p = formData.password;
    if (!p) return null;
    if (p.length < 6)
      return { label: 'Weak', color: 'bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.5)]', text: 'text-rose-300', width: 'w-1/4' };
    if (p.length < 8 || !/(?=.*[A-Z])(?=.*\d)/.test(p)) {
      return { label: 'Fair', color: 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.5)]', text: 'text-amber-300', width: 'w-2/4' };
    }
    if (p.length < 12)
      return { label: 'Good', color: 'bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.5)]', text: 'text-emerald-200', width: 'w-3/4' };
    return { label: 'Strong', color: 'bg-[#79e87e] shadow-[0_0_12px_rgba(121,232,126,0.65)]', text: 'text-[#9af69f]', width: 'w-full' };
  };

  const strength = passwordStrength();
  const passwordsMatch =
    Boolean(formData.confirmPassword) && formData.confirmPassword === formData.password;

  return (
    <PageWrapper variant="glass" backgroundLayer={<AmbientBokeh />}>
      <section className="flex-1 grid place-items-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="w-full max-w-6xl">
          {submitted ? (
            <div className="flex justify-center">
              <div
                className="glass-card-panel bg-white/10 backdrop-blur-xl p-8 sm:p-12 text-center max-w-lg w-full overflow-hidden animate-fade-up"
                style={{ animationDelay: '60ms' }}
              >
                <div
                  className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
                  aria-hidden="true"
                />

                <div className="relative mx-auto w-20 h-20 inline-flex items-center justify-center mb-6">
                  <span className="absolute inset-0 rounded-full bg-[#79e87e]/45 animate-lock-pulse" aria-hidden="true" />
                  <div className="relative w-20 h-20 bg-gradient-to-br from-[#8ff594] to-[#63db6a] text-[#032515] rounded-full grid place-items-center shadow-[0_10px_30px_rgba(121,232,126,0.48)]">
                    <Icon name="check" className="w-9 h-9" strokeWidth={2.4} />
                  </div>
                </div>

                <span className="inline-flex items-center gap-2 rounded-full border border-[#79e87e]/40 bg-[#79e87e]/[0.12] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9af69f]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#79e87e] shadow-[0_0_8px_#79e87e]" aria-hidden="true" />
                  WELCOME TO THE MARKET
                </span>

                <h1 className="text-3xl font-black tracking-[-0.045em] text-white mt-5 mb-2">
                  Registration Successful!
                </h1>
                <p className="text-emerald-100/75 text-sm mb-6">
                  Welcome to Local Farmer Marketplace,{' '}
                  <strong className="text-[#9af69f] font-bold">{formData.fullName}</strong>!
                </p>

                <div className="rounded-2xl bg-white/[0.07] border border-white/15 backdrop-blur-md p-5 text-xs text-emerald-50/85 mb-7 text-left space-y-2">
                  <p className="flex justify-between gap-4">
                    <span className="text-emerald-100/55 font-semibold">Account Role</span>
                    <strong className="capitalize text-white">{formData.accountType}</strong>
                  </p>
                  <p className="flex justify-between gap-4">
                    <span className="text-emerald-100/55 font-semibold">Email</span>
                    <strong className="text-white truncate">{formData.email}</strong>
                  </p>
                  <p className="flex justify-between gap-4">
                    <span className="text-emerald-100/55 font-semibold">Mobile</span>
                    <strong className="text-white">+91 {formData.phone}</strong>
                  </p>
                  {formData.accountType === 'farmer' && formData.farmName && (
                    <p className="flex justify-between gap-4">
                      <span className="text-emerald-100/55 font-semibold">Farm Name</span>
                      <strong className="text-[#9af69f]">{formData.farmName}</strong>
                    </p>
                  )}
                  <p className="text-emerald-100/50 text-[11px] pt-2.5 mt-2 border-t border-white/10">
                    Your account is stored securely and your password is protected with a one-way hash.
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <Link
                    href="/login"
                    className="btn-lime-glow w-full min-h-[3.25rem] rounded-full px-6 py-3.5 text-sm font-black hover:-translate-y-0.5 active:scale-[0.98]"
                  >
                    Proceed to Sign In
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setFormData(initialForm);
                      setErrors({});
                      setSubmitted(false);
                    }}
                    className="w-full min-h-[3.1rem] rounded-full border border-white/20 bg-white/[0.06] px-6 py-3 text-xs font-bold text-white/85 hover:bg-white/[0.12] hover:text-white active:scale-[0.98] transition-all"
                  >
                    Register Another Account
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid lg:grid-cols-[1.06fr_0.94fr] gap-6 items-stretch">
              {/* Left Registration Card */}
              <div
                className="glass-card-panel bg-white/10 backdrop-blur-xl p-6 sm:p-9 lg:p-11 flex flex-col justify-center order-1 overflow-hidden animate-fade-up"
                style={{ animationDelay: '60ms' }}
              >
                {/* Subtle top glass specular edge */}
                <div
                  className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
                  aria-hidden="true"
                />
                {/* Soft corner internal sheen */}
                <div
                  className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full bg-[#79e87e]/[0.09] blur-3xl"
                  aria-hidden="true"
                />

                <div className="relative z-10">
                  {/* Header */}
                  <div className="mb-7">
                    <div className="animate-fade-up" style={{ animationDelay: '90ms' }}>
                      <span className="inline-flex items-center gap-2 rounded-full border border-[#79e87e]/40 bg-[#79e87e]/[0.12] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9af69f] shadow-[0_0_20px_rgba(121,232,126,0.14)]">
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#79e87e] shadow-[0_0_8px_#79e87e]"
                          aria-hidden="true"
                        />
                        JOIN THE MARKET
                      </span>
                    </div>

                    <h1
                      className="text-3xl sm:text-[2.45rem] font-black tracking-[-0.045em] leading-[1.06] text-white mt-4 animate-fade-up"
                      style={{ animationDelay: '150ms' }}
                    >
                      Create Your Account
                    </h1>

                    <p
                      className="text-sm sm:text-[15px] text-emerald-100/70 mt-2.5 leading-relaxed animate-fade-up"
                      style={{ animationDelay: '200ms' }}
                    >
                      Join our regional product network as a buyer or producer.
                    </p>
                  </div>

                  {/* API Error Banner */}
                  {apiError && (
                    <div
                      role="alert"
                      className="mb-5 rounded-2xl border border-rose-300/35 bg-rose-500/15 backdrop-blur-md px-4 py-3.5 text-xs sm:text-sm font-semibold text-rose-100 flex items-start gap-2.5 shadow-[0_8px_24px_rgba(244,63,94,0.16)] animate-fade-up"
                    >
                      <Icon name="warning" className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
                      <p>{apiError}</p>
                    </div>
                  )}

                  {/* Validation Summary Banner */}
                  {Object.keys(errors).length > 0 && (
                    <div
                      role="alert"
                      className="mb-5 rounded-2xl border border-rose-300/35 bg-rose-500/15 backdrop-blur-md px-4 py-3.5 text-xs text-rose-100 flex items-start gap-2.5 shadow-[0_8px_24px_rgba(244,63,94,0.16)] animate-fade-up"
                    >
                      <Icon name="warning" className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-rose-50">Please correct the highlighted errors:</p>
                        <ul className="list-disc list-inside mt-1 space-y-0.5 text-rose-100/90">
                          {Object.values(errors).map((err, idx) => (
                            <li key={idx}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Customer / Farmer Role Selector Tabs with Sliding Glass Highlight */}
                  <div className="mb-6 animate-fade-up" style={{ animationDelay: '250ms' }}>
                    <div
                      role="tablist"
                      aria-label="Account role"
                      className="relative grid grid-cols-2 p-1.5 rounded-2xl bg-white/[0.06] border border-white/15 backdrop-blur-md shadow-[inset_0_2px_8px_rgba(0,0,0,0.22)]"
                    >
                      {/* Sliding Active Glass Highlight with Spring Curve */}
                      <span
                        aria-hidden="true"
                        className="role-tab-spring pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-0.375rem)] rounded-xl bg-gradient-to-br from-[#79e87e]/25 via-white/[0.16] to-white/[0.08] border border-[#79e87e]/45 shadow-[0_8px_24px_rgba(121,232,126,0.22),inset_0_1px_0_rgba(255,255,255,0.3)] backdrop-blur-md"
                        style={{
                          transform: isFarmer ? 'translate3d(100%, 0, 0)' : 'translate3d(0%, 0, 0)',
                        }}
                      />

                      {roleTabs.map(({ value, label, desc, icon }) => {
                        const selected = formData.accountType === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => handleRoleSelect(value)}
                            className={`relative z-10 py-3 px-3 sm:px-4 rounded-xl text-left transition-colors duration-200 active:scale-[0.985] ${
                              selected ? 'text-white' : 'text-emerald-100/60 hover:text-emerald-50/90'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`grid w-8 h-8 place-items-center rounded-lg shrink-0 transition-all duration-300 ${
                                  selected
                                    ? 'bg-[#79e87e] text-[#032515] shadow-[0_0_14px_rgba(121,232,126,0.45)]'
                                    : 'bg-white/[0.08] text-emerald-100/70'
                                }`}
                              >
                                <Icon name={icon} className="w-4 h-4" strokeWidth={2.1} />
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs sm:text-sm font-extrabold tracking-[-0.01em] leading-tight">
                                  {label}
                                </div>
                                <div
                                  className={`text-[11px] mt-0.5 truncate transition-colors duration-200 ${
                                    selected ? 'text-emerald-50/80' : 'text-emerald-100/45'
                                  }`}
                                >
                                  {desc}
                                </div>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Registration Form */}
                  <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    {/* Full Name */}
                    <div className="group animate-fade-up" style={{ animationDelay: '300ms' }}>
                      <label
                        htmlFor="register-fullName"
                        className="block text-xs sm:text-sm font-bold tracking-[-0.01em] text-emerald-50/90 mb-1.5"
                      >
                        Full Name <span className="text-[#79e87e]">*</span>
                      </label>
                      <div className="relative">
                        <span
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-100/45 transition-colors duration-200 group-focus-within:text-[#79e87e]"
                          aria-hidden="true"
                        >
                          <Icon name="user" className="w-[18px] h-[18px]" />
                        </span>
                        <input
                          id="register-fullName"
                          type="text"
                          name="fullName"
                          autoComplete="name"
                          value={formData.fullName}
                          onChange={handleChange}
                          placeholder={isFarmer ? 'e.g. Ramesh Chandra' : 'e.g. Ananya Sharma'}
                          className={`glass-input !pl-11 ${errors.fullName ? 'glass-input-error' : ''}`}
                        />
                      </div>
                      {errors.fullName && (
                        <p className="text-rose-300 text-xs font-medium mt-1.5">{errors.fullName}</p>
                      )}
                    </div>

                    {/* Smooth Animated Farmer Extra Fields Drawer */}
                    <div
                      className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-out ${
                        isFarmer
                          ? 'grid-rows-[1fr] opacity-100 !mt-4'
                          : 'grid-rows-[0fr] opacity-0 !mt-0 pointer-events-none'
                      }`}
                      aria-hidden={!isFarmer}
                    >
                      <div className="overflow-hidden">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-[#79e87e]/[0.07] border border-[#79e87e]/25 backdrop-blur-md">
                          <div className="group">
                            <label
                              htmlFor="register-farmName"
                              className="block text-xs font-bold text-emerald-50/90 mb-1.5"
                            >
                              Farm Name <span className="text-[#79e87e]">*</span>
                            </label>
                            <input
                              id="register-farmName"
                              type="text"
                              name="farmName"
                              tabIndex={isFarmer ? 0 : -1}
                              value={formData.farmName}
                              onChange={handleChange}
                              placeholder="e.g. Green Valley Farm"
                              className={`glass-input !py-2.5 !text-xs sm:!text-sm ${
                                errors.farmName ? 'glass-input-error' : ''
                              }`}
                            />
                            {errors.farmName && (
                              <p className="text-rose-300 text-[11px] font-medium mt-1">{errors.farmName}</p>
                            )}
                          </div>
                          <div className="group">
                            <label
                              htmlFor="register-location"
                              className="block text-xs font-bold text-emerald-50/90 mb-1.5"
                            >
                              State / Region
                            </label>
                            <input
                              id="register-location"
                              type="text"
                              name="location"
                              tabIndex={isFarmer ? 0 : -1}
                              value={formData.location}
                              onChange={handleChange}
                              placeholder="e.g. Punjab, India"
                              className="glass-input !py-2.5 !text-xs sm:!text-sm"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Email Address */}
                    <div className="group animate-fade-up" style={{ animationDelay: '350ms' }}>
                      <label
                        htmlFor="register-email"
                        className="block text-xs sm:text-sm font-bold tracking-[-0.01em] text-emerald-50/90 mb-1.5"
                      >
                        Email Address <span className="text-[#79e87e]">*</span>
                      </label>
                      <div className="relative">
                        <span
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-100/45 transition-colors duration-200 group-focus-within:text-[#79e87e]"
                          aria-hidden="true"
                        >
                          <Icon name="mail" className="w-[18px] h-[18px]" />
                        </span>
                        <input
                          id="register-email"
                          type="email"
                          name="email"
                          autoComplete="email"
                          value={formData.email}
                          onChange={handleChange}
                          placeholder="name@example.com"
                          className={`glass-input !pl-11 ${errors.email ? 'glass-input-error' : ''}`}
                        />
                      </div>
                      {errors.email && (
                        <p className="text-rose-300 text-xs font-medium mt-1.5">{errors.email}</p>
                      )}
                    </div>

                    {/* Mobile Number (+91) */}
                    <div className="group animate-fade-up" style={{ animationDelay: '400ms' }}>
                      <label
                        htmlFor="register-phone"
                        className="block text-xs sm:text-sm font-bold tracking-[-0.01em] text-emerald-50/90 mb-1.5"
                      >
                        Mobile Number <span className="text-[#79e87e]">*</span>
                      </label>
                      <div className="flex gap-2.5">
                        <span className="inline-flex items-center justify-center px-3.5 rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-md text-xs sm:text-sm font-extrabold text-[#9af69f] select-none shrink-0">
                          +91
                        </span>
                        <div className="relative flex-1">
                          <span
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-100/45 transition-colors duration-200 group-focus-within:text-[#79e87e]"
                            aria-hidden="true"
                          >
                            <Icon name="phone" className="w-[17px] h-[17px]" />
                          </span>
                          <input
                            id="register-phone"
                            type="tel"
                            name="phone"
                            autoComplete="tel-national"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="9876543210"
                            maxLength={10}
                            className={`glass-input !pl-11 ${errors.phone ? 'glass-input-error' : ''}`}
                          />
                        </div>
                      </div>
                      {errors.phone && (
                        <p className="text-rose-300 text-xs font-medium mt-1.5">{errors.phone}</p>
                      )}
                    </div>

                    {/* Password */}
                    <div className="group animate-fade-up" style={{ animationDelay: '450ms' }}>
                      <label
                        htmlFor="register-password"
                        className="block text-xs sm:text-sm font-bold tracking-[-0.01em] text-emerald-50/90 mb-1.5"
                      >
                        Password <span className="text-[#79e87e]">*</span>
                      </label>
                      <div className="relative">
                        <span
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-100/45 transition-colors duration-200 group-focus-within:text-[#79e87e]"
                          aria-hidden="true"
                        >
                          <Icon name="lock" className="w-[18px] h-[18px]" />
                        </span>
                        <input
                          id="register-password"
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          autoComplete="new-password"
                          value={formData.password}
                          onChange={handleChange}
                          placeholder="At least 8 chars, 1 uppercase, 1 number"
                          className={`glass-input !pl-11 !pr-14 ${errors.password ? 'glass-input-error' : ''}`}
                        />
                        <EyeToggleButton
                          shown={showPassword}
                          onToggle={() => setShowPassword((prev) => !prev)}
                          label={showPassword ? 'Hide password' : 'Show password'}
                        />
                      </div>

                      {strength && (
                        <div className="mt-2">
                          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${strength.color} ${strength.width}`}
                            />
                          </div>
                          <p className="text-[11px] text-emerald-100/55 mt-1">
                            Strength: <span className={`font-bold ${strength.text}`}>{strength.label}</span>
                          </p>
                        </div>
                      )}
                      {errors.password && (
                        <p className="text-rose-300 text-xs font-medium mt-1.5">{errors.password}</p>
                      )}
                    </div>

                    {/* Confirm Password */}
                    <div className="group animate-fade-up" style={{ animationDelay: '500ms' }}>
                      <label
                        htmlFor="register-confirmPassword"
                        className="block text-xs sm:text-sm font-bold tracking-[-0.01em] text-emerald-50/90 mb-1.5"
                      >
                        Confirm Password <span className="text-[#79e87e]">*</span>
                      </label>
                      <div className="relative">
                        <span
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-100/45 transition-colors duration-200 group-focus-within:text-[#79e87e]"
                          aria-hidden="true"
                        >
                          <Icon name="shield" className="w-[18px] h-[18px]" />
                        </span>
                        <input
                          id="register-confirmPassword"
                          type={showConfirm ? 'text' : 'password'}
                          name="confirmPassword"
                          autoComplete="new-password"
                          value={formData.confirmPassword}
                          onChange={handleChange}
                          placeholder="Re-enter your password"
                          className={`glass-input !pl-11 !pr-14 ${
                            errors.confirmPassword ? 'glass-input-error' : ''
                          }`}
                        />
                        <EyeToggleButton
                          shown={showConfirm}
                          onToggle={() => setShowConfirm((prev) => !prev)}
                          label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                        />
                      </div>
                      {passwordsMatch && (
                        <p className="text-[#9af69f] text-xs mt-1.5 font-semibold flex items-center gap-1.5">
                          <Icon name="check" className="w-4 h-4" strokeWidth={2.4} />
                          Passwords match
                        </p>
                      )}
                      {errors.confirmPassword && (
                        <p className="text-rose-300 text-xs font-medium mt-1.5">{errors.confirmPassword}</p>
                      )}
                    </div>

                    {/* Submit Button */}
                    <div className="pt-2 animate-fade-up" style={{ animationDelay: '550ms' }}>
                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-lime-glow w-full min-h-[3.35rem] rounded-full px-6 py-3.5 text-sm sm:text-[15px] font-black tracking-[-0.01em] hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-75 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:active:scale-100"
                      >
                        {loading ? (
                          <>
                            <svg
                              className="w-4 h-4 animate-spin text-[#032515]"
                              viewBox="0 0 24 24"
                              fill="none"
                              aria-hidden="true"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="3.5"
                              />
                              <path
                                className="opacity-90"
                                fill="currentColor"
                                d="M4 12a8 8 0 0 1 8-8v3.2A4.8 4.8 0 0 0 7.2 12H4Z"
                              />
                            </svg>
                            <span>Creating Account…</span>
                          </>
                        ) : (
                          <span className="relative inline-grid place-items-center h-5 overflow-hidden">
                            <span
                              className={`col-start-1 row-start-1 transition-all duration-300 ease-out ${
                                isFarmer ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100'
                              }`}
                            >
                              Create Customer Account
                            </span>
                            <span
                              className={`col-start-1 row-start-1 transition-all duration-300 ease-out ${
                                isFarmer ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
                              }`}
                            >
                              Create Farmer Account
                            </span>
                          </span>
                        )}
                      </button>
                    </div>
                  </form>

                  {/* Login Link */}
                  <p
                    className="text-center text-sm text-emerald-100/65 mt-7 pt-5 border-t border-white/15 animate-fade-up"
                    style={{ animationDelay: '600ms' }}
                  >
                    Already registered?{' '}
                    <Link
                      href="/login"
                      className="font-extrabold text-[#79e87e] hover:text-[#a6f7aa] underline-offset-4 hover:underline transition-colors"
                    >
                      Sign in to your account
                    </Link>
                  </p>
                </div>
              </div>

              {/* Right Visual Card */}
              <aside
                className="relative min-h-[28rem] sm:min-h-[34rem] lg:min-h-0 overflow-hidden rounded-[2.25rem] border border-white/20 shadow-[0_32px_90px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.22)] order-2 animate-fade-up"
                style={{ animationDelay: '160ms' }}
              >
                <Image
                  src={photoSrc}
                  alt="Fresh colorful local farm products at a farmers market"
                  fill
                  priority
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  onError={() => {
                    if (photoSrc !== PRODUCE_FALLBACK_IMAGE) setPhotoSrc(PRODUCE_FALLBACK_IMAGE);
                  }}
                  className="object-cover animate-ken-burns"
                />

                {/* Emerald atmospheric vignette */}
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#02190e]/85 via-[#032515]/25 to-[#032515]/10"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15 rounded-[2.25rem]"
                  aria-hidden="true"
                />

                {/* Bottom Frosted Glass Overlay */}
                <div
                  className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-6 animate-fade-up"
                  style={{ animationDelay: '320ms' }}
                >
                  <div className="glass-overlay-panel rounded-[1.75rem] p-6 sm:p-7 text-white">
                    <div className="relative inline-flex items-center justify-center w-12 h-12">
                      <span
                        className="absolute inset-0 rounded-full bg-[#79e87e]/50 animate-lock-pulse"
                        aria-hidden="true"
                      />
                      <span
                        className="absolute -inset-1.5 rounded-full bg-[#79e87e]/25 blur-md"
                        aria-hidden="true"
                      />
                      <span className="relative grid w-12 h-12 place-items-center rounded-full bg-gradient-to-br from-[#8ff594] to-[#63db6a] text-[#032515] shadow-[0_6px_24px_rgba(121,232,126,0.52)]">
                        <Icon name="user" className="w-5 h-5" strokeWidth={2.2} />
                      </span>
                    </div>

                    <h2 className="text-2xl sm:text-[1.85rem] font-black tracking-[-0.04em] leading-[1.12] text-white mt-5">
                      One market, built around your role.
                    </h2>
                    <p className="text-sm text-emerald-50/75 mt-2.5 leading-relaxed">
                      Shop as a customer or create a farm storefront as a grower.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>
    </PageWrapper>
  );
}

function EyeToggleButton({ shown, onToggle, label }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={shown}
      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl inline-flex items-center justify-center text-[#98f29c] hover:bg-white/10 hover:text-white active:scale-90 transition-all"
    >
      <span className="relative w-5 h-5 inline-flex items-center justify-center" aria-hidden="true">
        <span
          className={`absolute inset-0 inline-flex items-center justify-center transition-all duration-300 ease-out ${
            shown ? 'opacity-0 scale-75 -rotate-12' : 'opacity-100 scale-100 rotate-0'
          }`}
        >
          <Icon name="eye" className="w-[18px] h-[18px]" />
        </span>
        <span
          className={`absolute inset-0 inline-flex items-center justify-center transition-all duration-300 ease-out ${
            shown ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-75 rotate-12'
          }`}
        >
          <Icon name="eyeOff" className="w-[18px] h-[18px]" />
        </span>
      </span>
    </button>
  );
}
