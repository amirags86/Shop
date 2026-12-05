'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AnimatedSVG from '../components/AnimatedSVG/AnimatedSVG';

interface UserDataForm {
  name: string;
  email?: string;
}

export default function Login() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code' | 'register'>('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userData, setUserData] = useState<UserDataForm>({ name: '' });
  const [verificationId, setVerificationId] = useState<string | null>(null);
  
  // **اضافه کردن state برای تایمر**
  const [timer, setTimer] = useState<number>(0);
  const [canResend, setCanResend] = useState<boolean>(true);

  // **تایمر 3 دقیقه‌ای**
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timer]);

  // **تابع فرمت کردن زمان**
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // مرحله اول: ارسال کد تایید
  // در قسمت handleSendCode:
const handleSendCode = async (e: React.FormEvent) => {
  e.preventDefault();
  
  // اعتبارسنجی شماره موبایل
  const iranMobileRegex = /^09\d{9}$/;
  if (!iranMobileRegex.test(phone)) {
    setError('لطفا شماره موبایل معتبر وارد کنید (مثال: 09123456789)');
    return;
  }

  setLoading(true);
  setError(null);

  try {
    const response = await fetch('/api/auth/send-verification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ phone }),
    });

    const responseText = await response.text();
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      throw new Error(`پاسخ نامعتبر از سرور: ${responseText.substring(0, 100)}...`);
    }

    if (!response.ok) {
      throw new Error(data.error || `خطای HTTP ${response.status}`);
    }

    setVerificationId(data.verificationId);
    setStep('code');
    setTimer(3 * 60)
    setCanResend(false)
  } catch (err) {
    setError(err instanceof Error ? err.message : 'خطای ناشناخته');
  } finally {
    setLoading(false);
  }
};

  // **تابع ارسال مجدد کد**
  const handleResendCode = async () => {
    if (!canResend || loading) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/auth/send-verification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phone }),
      });

      const responseText = await response.text();
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        throw new Error(`پاسخ نامعتبر از سرور: ${responseText.substring(0, 100)}...`);
      }

      if (!response.ok) {
        throw new Error(data.error || `خطای HTTP ${response.status}`);
      }

      setVerificationId(data.verificationId);
      // شروع مجدد تایمر
      setTimer(3 * 60); // 180 ثانیه
      setCanResend(false);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطای ناشناخته');
    } finally {
      setLoading(false);
    }
  };

  // در قسمت handleVerifyCode:
const handleVerifyCode = async (e: React.FormEvent) => {
  e.preventDefault();
  
  if (code.length !== 5 || !/^\d{5}$/.test(code)) {
    setError('کد تایید باید 5 رقم باشد');
    return;
  }

  setLoading(true);
  setError(null);

  try {
    const response = await fetch('/api/auth/verify-code', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        phone,
        code
      }),
    });

    const responseText = await response.text();
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      throw new Error(`پاسخ نامعتبر از سرور: ${responseText.substring(0, 100)}...`);
    }

    // وقتی کاربر لاگین میشه و اطلاعات کاربر رو از API میگیریم
    if (response.ok && data.success === true) {
      // کد صحیح است
      if (data.userExists) {
        // کاربر وجود دارد - ورود
        if (data.token) {
          localStorage.setItem('token', data.token); // **JWT توکن**
        }
        
        
        router.push('/dashboard');
        router.refresh();
      } else {
        // کاربر جدید - رفتن به صفحه ثبت نام
        localStorage.setItem('register_phone', phone);
        router.push('/register');
      }
    } else {
      // کد اشتباه است
      throw new Error(data.error || data.message || 'کد تایید اشتباه است');
    }
  } catch (err) {
    setError(err instanceof Error ? err.message : 'کد تایید اشتباه است');
  } finally {
    setLoading(false);
  }
};

  // مرحله سوم: ثبت نام کاربر جدید
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userData.name.trim()) {
      setError('لطفا نام خود را وارد کنید');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          phone,
          name: userData.name,
          email: userData.email
        }),
      });

      const responseText = await response.text();
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        throw new Error(`پاسخ نامعتبر از سرور: ${responseText.substring(0, 100)}...`);
      }

      // این قسمت اصلاح شد - بررسی صحت ثبت نام
      if (!response.ok || !data.success) {
        throw new Error(data.error || data.message || 'خطا در ثبت اطلاعات');
      }

      // ثبت موفق - ورود به سایت
      if (data.token) {
        localStorage.setItem('token', data.token);
      }
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت اطلاعات');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // فقط اجازه اعداد را می‌دهد
    if (!/[0-9]/.test(e.key) && e.key !== 'Backspace') {
      e.preventDefault();
    }
  };

  // تابع برگشت به صفحه قبل
  const handleGoBack = () => {
    if (step === 'code') {
      setStep('phone');
      setError(null);
      setCode('');
      // **ریست کردن تایمر**
      setTimer(0);
      setCanResend(true);
    } else if (step === 'register') {
      setStep('code');
      setError(null);
    } else {
      // اگر در مرحله phone هستیم، به صفحه اصلی برود
      router.push('/');
    }
  };

  return (
    <div className="min-h-screen text-white flex justify-center items-center">
      <div className='min-w-full min-h-screen absolute flex justify-center items-center md:left-56 md:bottom-20'>
        <AnimatedSVG />
      </div>
      <div className="w-full max-w-sm bg-white backdrop-blur-md bg-opacity-10 p-8 rounded-2xl shadow-md z-10">
        
        {/* دکمه برگشت به صفحه قبل */}
        <div className="flex justify-start mb-4">
          <button
            onClick={handleGoBack}
            className="flex items-center gap-2 text-white hover:text-gray-300 transition"
          >
            <span className="text-xl">←</span>
            <span className="text-sm">بازگشت</span>
          </button>
        </div>

        {/* مرحله ورود شماره موبایل */}
        {step === 'phone' && (
          <>
            <h2 className="text-3xl ray-black mb-6 text-center">ورود با شماره موبایل</h2>
            <form onSubmit={handleSendCode} className="space-y-6">
              <div>
                <input
                  id="phone"
                  type="tel"
                  maxLength={11}
                  placeholder="شماره موبایل "
                  onKeyDown={handleKeyDown}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-inherit text-center ray-regular text-lg text-white px-3 pt-2 pb-1 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              {error && <p className="text-red-600 text-sm text-center">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2 rounded-full text-white font-semibold ${
                  loading ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                } transition`}
              >
                {loading ? 'در حال ارسال...' : 'ارسال کد تایید'}
              </button>
              <div className='flex justify-center'>
                <p className='text-gray-400 text-center opacity-70'>
                  ثبت نام و ورود به معنای قبول کردن 
                  <br/><Link href="/terms" className='text-white'> شرایط و قوانین </Link>
                  است.
                </p>
              </div>
            </form>
          </>
        )}

        {/* مرحله وارد کردن کد تایید */}
        {step === 'code' && (
          <>
            <h2 className="text-3xl ray-black mb-6 text-center">ورود با کد تایید</h2>
            <p className="text-center text-gray-300 mb-4">کد تایید به شماره <span className='text-white'>{phone}</span> ارسال شد</p>
            <form onSubmit={handleVerifyCode} className="space-y-6">
              <div>
                <input
                  id="code"
                  type="text"
                  maxLength={5}
                  placeholder="کد تایید"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-inherit text-center ray-regular text-lg text-white px-3 pt-2 pb-1 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 tracking-widest"
                  required
                />
              </div>

              {error && <p className="text-red-600 text-sm text-center">{error}</p>}

              <button
                type="submit"
                disabled={loading || code.length !== 5}
                className={`w-full py-2 rounded-full text-white font-semibold ${
                  loading || code.length !== 5 
                    ? 'bg-blue-300 cursor-not-allowed' 
                    : 'bg-blue-600 hover:bg-blue-700'
                } transition`}
              >
                {loading ? 'در حال بررسی...' : 'ورود'}
              </button>
              
              {/* **قسمت تایمر ارسال مجدد** */}
              <div className="w-full flex justify-center">
                {!canResend && timer > 0 ? (
                  <div className="text-center text-gray-300 text-sm mt-2">
                    می‌توانید کد را مجدد ارسال کنید در: {formatTime(timer)}
                  </div>
                ) : (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleResendCode}
                      className="ray-black py-2 px-5 w-full rounded-full border border-gray-300 bg-gray-100 hover:bg-gray-300 text-black transition"
                    >
                      ارسال مجدد کد تایید
                    </button>
                )}
              </div>
              
              <div className='w-full flex justify-center'>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoBack}
                  className="w-full mt-2 py-2 ray-bold px-5  hover:text-gray-200 text-white transition"
                >
                  <span className='px-2'> بازگشت به مرحله قبل </span>
                  &larr;
                </button>
              </div>
            </form>
          </>
        )}

        {/* مرحله ثبت نام کاربر جدید */}
        {step === 'register' && (
          <>
            <h2 className="text-2xl font-bold mb-6 text-center">تکمیل اطلاعات</h2>
            <p className="text-center text-gray-600 mb-4">
              خوش آمدی دوست عزیز ! برای ادامه لطفا اطلاعات خود را تکمیل کنید.
            </p>
            <form onSubmit={handleRegister} className="space-y-6">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  نام و نام خانوادگی
                </label>
                <input
                  id="name"
                  type="text"
                  placeholder="نام کامل خود را وارد کنید"
                  value={userData.name}
                  onChange={(e) => setUserData({...userData, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  ایمیل (اختیاری)
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="example@email.com"
                  value={userData.email || ''}
                  onChange={(e) => setUserData({...userData, email: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {error && <p className="text-red-600 text-sm text-center">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2 rounded-md text-white font-semibold ${
                  loading ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                } transition`}
              >
                {loading ? 'در حال ثبت...' : 'ثبت و ورود'}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setStep('code');
                  setError(null);
                }}
                className="w-full mt-2 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 transition"
              >
                بازگشت به مرحله قبل
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}