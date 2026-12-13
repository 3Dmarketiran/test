import React from "react";
import { Link } from "react-router-dom";
import { useSeo } from "../lib/seo";

const FAQ: Array<[string, string]> = [
  ["3DMarketIran دقیقاً چه کاری انجام می‌دهد؟", "یک ویترین سه‌بعدی و واقعیت افزوده است که مشتری را با فروشنده آشنا می‌کند. در قیمت، کیفیت، ارسال یا خدمات پس از فروش دخالتی ندارد."],
  ["چطور محصول را در AR ببینم؟", "در صفحه‌ی محصول روی «مشاهده در AR» بزنید. در اندروید به Chrome و ARCore نیاز است و در iPhone از Safari (Quick Look) استفاده می‌شود."],
  ["دکمه‌ی AR فعال نمی‌شود، چه کنم؟", "بررسی کنید مرورگر به‌روز باشد، Google Play Services for AR نصب باشد و دسترسی دوربین مجاز باشد. اگر مدل کامل بارگذاری نشده، چند ثانیه صبر کنید."],
  ["مدل روی سطح قرار نمی‌گیرد.", "گوشی را آهسته روی کف یا میز حرکت دهید و نور کافی داشته باشید. سطح‌های براق یا بدون بافت ردیابی را سخت می‌کنند."],
  ["چطور مدل را بزرگ یا کوچک کنم؟", "در AR با دو انگشت (pinch) بزرگ‌نمایی و کوچک‌نمایی کنید. در نمای سه‌بعدی داخل صفحه از دکمه‌های + و − یا چرخ ماوس استفاده کنید."],
  ["چطور فروشنده شوم؟", "از صفحه‌ی «اشتراک فروشندگان» یک طرح انتخاب کنید و با ما تماس بگیرید."],
  ["چه فرمت‌هایی بارگذاری می‌شود؟", "GLB یا GLTF برای وب و اندروید، و USDZ برای Quick Look در iOS."],
  ["چطور با پشتیبانی تماس بگیرم؟", "از صفحه‌ی تماس با ما پیام بفرستید یا با شماره‌ی درج‌شده در پایین سایت تماس بگیرید."],
];

export default function Support() {
  useSeo({ title: "پشتیبانی و سوالات متداول | 3DMarketIran", description: "پاسخ سوال‌های رایج درباره‌ی نمایش سه‌بعدی، واقعیت افزوده، فروشندگان و پشتیبانی 3DMarketIran.", canonicalPath: "/support/" });
  return (
    <section className="section"><div className="container">
      <div className="section-head"><div><h1>پشتیبانی</h1><p>راهنما و پاسخ سوال‌های متداول</p></div></div>
      <div className="support-cards">
        <Link to="/ar/" className="support-card"><strong>راهنمای AR</strong><span>پیش‌نیازها و مراحل ورود به واقعیت افزوده</span></Link>
        <Link to="/contact/" className="support-card"><strong>تماس با ما</strong><span>پیام بفرستید یا تماس بگیرید</span></Link>
        <Link to="/plans/" className="support-card"><strong>اشتراک فروشندگان</strong><span>طرح‌ها و شرایط فروشندگان</span></Link>
      </div>
      <h2 className="support-title">سوالات متداول</h2>
      <div className="faq">
        {FAQ.map(([q, a]) => (<details key={q}><summary>{q}</summary><p>{a}</p></details>))}
      </div>
    </div></section>
  );
}
