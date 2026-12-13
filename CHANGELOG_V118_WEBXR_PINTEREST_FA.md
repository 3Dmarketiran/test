# V118 — WebXR برای اندروید + بازطراحی پینترستی

## AR
- `ar-modes` از `scene-viewer webxr quick-look` به `webxr scene-viewer quick-look` تغییر کرد.
- model-viewer اولین حالت پشتیبانی‌شده را انتخاب می‌کند؛ پس اندروید/Chrome با ARCore مستقیم WebXR را اجرا می‌کند و Scene Viewer فقط وقتی WebXR در دسترس نیست به‌عنوان جایگزین می‌ماند. iOS همچنان Quick Look است.
- فلو «آماده‌سازی ← ورود به AR» (V63) بدون تغییر ماند.

## طراحی
- فایل جدید `src/styles/pinterest.css` (آخرین stylesheet بارگذاری‌شده).
- شبکه‌ی ماسونری با ستون‌های حداقل ۲۳۶px و فاصله ۱۶px (موبایل: ۲ ستون با فاصله ۸px).
- `ProductCard` بازنویسی شد: تصویر با نسبت طبیعی، دکمه‌ی «ذخیره» (در localStorage)، نشان 3D/AR.
- مقیاس ۴px: فاصله‌ها ۴/۸/۱۲/۱۶/۲۴/۳۲/۴۸، شعاع‌ها ۱۶/۲۴/۳۲.
