import React from "react";
import { useLocation } from "react-router-dom";
import { useSeo } from "../lib/seo";

type Doc = { title: string; description: string; sections: Array<[string, string]> };
const DOCS: Record<string, Doc> = {
  "/terms/": { title: "شرایط استفاده", description: "شرایط استفاده از پلتفرم 3DMarketIran برای بازدیدکنندگان و فروشندگان.", sections: [
    ["ماهیت خدمات", "3DMarketIran ویترین سه‌بعدی و واقعیت افزوده است و مشتریان را به فروشندگان معرفی می‌کند. پلتفرم طرف معامله نیست و در قیمت، کیفیت، ارسال یا خدمات پس از فروش دخالتی ندارد."],
    ["مسئولیت فروشندگان", "فروشندگان مسئول صحت اطلاعات، تصاویر، مدل‌ها و قیمت محصولات خود و رعایت قوانین مربوط به محتوا و حقوق مالکیت هستند."],
    ["استفاده‌ی مجاز", "استفاده از سایت برای فعالیت غیرقانونی، بارگذاری محتوای متعلق به دیگران بدون مجوز یا اخلال در عملکرد سرویس مجاز نیست."],
    ["تغییر شرایط", "این شرایط ممکن است به‌روزرسانی شود. ادامه‌ی استفاده از سایت به معنای پذیرش نسخه‌ی جدید است."]] },
  "/privacy/": { title: "حریم خصوصی", description: "نحوه‌ی جمع‌آوری و استفاده از اطلاعات در 3DMarketIran.", sections: [
    ["اطلاعاتی که جمع‌آوری می‌شود", "اطلاعات تماس که خودتان در فرم‌ها وارد می‌کنید و آمار کلی بازدید برای بهبود سرویس."],
    ["استفاده از اطلاعات", "از اطلاعات برای پاسخ به پیام‌ها، ارائه‌ی خدمات به فروشندگان و بهبود تجربه‌ی کاربری استفاده می‌شود."],
    ["ذخیره‌سازی روی دستگاه", "فهرست «ذخیره‌شده‌ها» فقط در مرورگر شما نگه داشته می‌شود و به سرور ارسال نمی‌شود."],
    ["تماس", "برای درخواست درباره‌ی اطلاعات خود از صفحه‌ی تماس با ما اقدام کنید."]] },
  "/cookies/": { title: "سیاست کوکی", description: "کوکی‌ها و ذخیره‌سازی محلی که 3DMarketIran استفاده می‌کند.", sections: [
    ["ذخیره‌سازی محلی", "برای نگه‌داشتن فهرست ذخیره‌شده‌ها و تنظیمات نمایش از ذخیره‌سازی مرورگر (localStorage) استفاده می‌شود."],
    ["آمار بازدید", "ممکن است رویدادهای ساده‌ی استفاده (مثل باز شدن نمایشگر سه‌بعدی) برای بهبود سرویس ثبت شود."],
    ["مدیریت", "می‌توانید داده‌های سایت را از تنظیمات مرورگر پاک کنید."]] },
};

export default function Legal() {
  const { pathname } = useLocation();
  const key = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const doc = DOCS[key] || DOCS["/terms/"];
  useSeo({ title: `${doc.title} | 3DMarketIran`, description: doc.description, canonicalPath: DOCS[key] ? key : "/terms/" });
  return (
    <section className="section"><div className="container"><article className="article">
      <h1>{doc.title}</h1>
      {doc.sections.map(([h, t]) => (<div key={h}><h2>{h}</h2><p>{t}</p></div>))}
    </article></div></section>
  );
}
