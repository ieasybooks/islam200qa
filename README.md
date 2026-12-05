<h1 dir="rtl">الإسلام في ٢٠٠ سؤال وجواب</h1>

<p dir="rtl">يسعى تطبيق الإسلام في ٢٠٠ سؤال وجواب إلى تقريب العقيدة الصحيحة إلى أفهام المسلمين من خلال توفير محتوى كتاب "أعلام السنة المنشورة لاعتقاد الطائفة الناجية المنصورة" للشيخ "حافظ بن أحمد الحكمي" بشرح الشيخ "إبراهيم رفيق" بطريقة حديثة، سهلة وممتعة وفي متناول الجميع بتضمينه لشرح الكتاب المرئي والمسموع ليتمكن المسلم من قراءة المحتوى ومتابعة الشرح في آنٍ واحد.</p>

<h2 dir="rtl">هدف المستودع</h2>

<p dir="rtl">إنشاء تطبيق لكتاب أعلام السنة المنشورة لاعتقاد الطائفة الناجية المنصورة من تأليف الشيخ حافظ بن أحمد الحكمي على منصات Android، iOS، والويب.</p>

<h2 dir="rtl">كيف يمكنني الحصول عليه؟</h2>

<p dir="rtl">رابط موقع التطبيق: https://islam200qa.ieasybooks.com</p>

<div dir="rtl">
  <a href='https://play.google.com/store/apps/details?id=com.easybooks.islam200qa&pcampaignid=pcampaignidMKT-Other-global-all-co-prtnr-py-PartBadge-Mar2515-1'><img width="250" alt='احصل عليه من Google Play' src='https://play.google.com/intl/en_us/badges/static/images/badges/ar_badge_web_generic.png'/></a>
</div>

<div dir="rtl">
  &nbsp;&nbsp;&nbsp;&nbsp;<a href="https://apps.apple.com/app/id6843325425"><img width="218" src="https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/ar-ar?size=250x83" alt="تنزيل من App Store"/></a>
</div>

## Development

One Expo app (`apps/app`) for iOS, Android and the website, with the book's text built in and each lesson's video and audio on `islam200qa-media.ieasybooks.com`.

```sh
mise install
mise exec -- bun install
mise exec -- bun run dev      # the app on port 8091, with the book built first
mise exec -- bun run check    # the typecheck and tests
```

The media host only answers the website's own address, so to play lessons from a local web build, serve the encoded media (`media/out`, from `bun run media:build`) with `bun run media:serve` and start the app with `EXPO_PUBLIC_MEDIA_URL=http://<LAN address>:8790`. `bun run media:upload` uploads it (see `scripts/upload-media.ts`). Releases are in [docs/releasing.md](docs/releasing.md) and the website's deploys in [docs/web-deployment.md](docs/web-deployment.md).
