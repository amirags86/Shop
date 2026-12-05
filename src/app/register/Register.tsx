'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface UserDataForm {
  name: string;
  email?: string;
}

export default function Register() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [userData, setUserData] = useState<UserDataForm>({ name: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // چک کردن شماره موبایل از localStorage یا query params
  useEffect(() => {
    const storedPhone = localStorage.getItem('register_phone');
    if (storedPhone) {
      setPhone(storedPhone);
    } else {
      // اگر شماره نباشه، برگرد به صفحه لاگین
      router.push('/login');
    }
  }, [router]);

  // در قسمت handleRegister:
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
      localStorage.setItem('token', data.token); // **JWT توکن**
    }
    router.push('/dashboard');
    router.refresh();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'خطا در ثبت اطلاعات');
  } finally {
    setLoading(false);
  }
};
  return (
    <div className="min-h-screen flex flex-col justify-center items-center py-12 sm:px-6 lg:px-8 ray-regular">
      <div className="w-full max-w-md bg-white backdrop-blur-md bg-opacity-10 p-8 rounded-2xl shadow-md">
        <h2 className="text-2xl font-bold mb-2 text-center ray-black">تکمیل اطلاعات</h2>
        <p className="text-center text-gray-500 mb-6">
        خوش آمدی دوست عزیز ! برای ادامه ، لطفا اطلاعات خود را کامل کنید.
        </p>
        
        <form onSubmit={handleRegister} className="space-y-2">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-400 mb-1">
              نام و نام خانوادگی
            </label>
            <input
              id="name"
              type="text"
              placeholder="نام کامل خود را وارد کنید"
              value={userData.name}
              onChange={(e) => setUserData({...userData, name: e.target.value})}
              className="w-full bg-inherit text-center ray-regular text-lg text-white px-3 pt-2 pb-1 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-400 mb-1">
              ایمیل (اختیاری)
            </label>
            <input
              id="email"
              type="email"
              placeholder="example@email.com"
              value={userData.email || ''}
              onChange={(e) => setUserData({...userData, email: e.target.value})}
              className="w-full mb-8 bg-inherit text-center ray-regular text-lg text-white px-3 pt-2 pb-1 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && <p className="text-red-600 text-sm text-center">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2 rounded-full text-white ray-bold text-lg ${
              loading ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
            } transition`}
          >
            {loading ? 'در حال ثبت...' : 'ثبت و ورود'}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => {
              router.push('/login');
              localStorage.removeItem('register_phone');
            }}
            className="w-full mt-2 py-2 rounded-full ray-bold border border-gray-300 text-white hover:text-gray-900 hover:bg-gray-100 transition"
          >
            لغو و بازگشت
          </button>
        </form>
      </div>
    </div>
  );
}