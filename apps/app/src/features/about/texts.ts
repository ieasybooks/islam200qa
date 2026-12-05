// The About, Privacy policy, Terms of use and Contact & support pages: Arabic at /about,
// /privacy, /terms and /support, English at /en/…. The texts EasyBooks' apps share, changed only
// where this app differs (awaiting approval): iOS, lessons saved and downloaded on the device, and
// no YouTube or Google.
// A paragraph links with [its words](address).

export type Section = { title: string; body: string[] };
export type PageText = { label: string; title: string; updated: string | null; lead: string; sections: Section[] };
export type PageId = "about" | "privacy" | "terms" | "support";


export const PAGES: Record<PageId, { ar: PageText; en: PageText }> = {
  "about": {
    "ar": {
      "label": "عن التطبيق",
      "title": "عن «الإسلام في ٢٠٠ سؤال وجواب»",
      "updated": null,
      "lead": "يقدّم تطبيق «الإسلام في ٢٠٠ سؤال وجواب» العقيدة الإسلامية في مئتي سؤال وجواب، مع شرح مرئي وصوتي لكل سؤال.",
      "sections": [
        {
          "title": "ما يقدّمه التطبيق",
          "body": [
            "أسئلة الكتاب وأجوبتها محفوظة داخل التطبيق، فتقرؤها دون اتصال بالإنترنت، ولكل سؤال درس مرئي تشاهده أو تستمع إليه. ويتذكّر التطبيق أين توقفت في كل درس، ويمكنك حفظ الدروس، وتنزيلها لمشاهدتها أو سماعها دون اتصال، ومشاركة أي سؤال برابط."
          ]
        },
        {
          "title": "مصدر المحتوى",
          "body": [
            "نص التطبيق كتاب «أعلام السنة المنشورة لاعتقاد الطائفة الناجية المنصورة» للشيخ حافظ بن أحمد الحكمي، بشرح مرئي وصوتي للشيخ إبراهيم رفيق."
          ]
        },
        {
          "title": "مَن يطوّر التطبيق",
          "body": [
            "«الإسلام في ٢٠٠ سؤال وجواب» من تطوير الكتب المُيسّرة، وهو مجاني وخالٍ من الإعلانات، ويمكنك استخدامه دون حساب.",
            "تابع الكتب المُيسّرة على [تيليجرام](https://t.me/ieasybooks) و[يوتيوب](https://youtube.com/@ieasybooks) و[X](https://x.com/iieasybooks) و[فيسبوك](https://fb.com/ieasybooks) و[GitHub](https://github.com/ieasybooks)."
          ]
        }
      ]
    },
    "en": {
      "label": "About",
      "title": "About Islam in 200 Q&A",
      "updated": null,
      "lead": "Islam in 200 Q&A presents the Islamic creed in 200 questions and answers, each with a video and an audio explanation.",
      "sections": [
        {
          "title": "What's in Islam in 200 Q&A",
          "body": [
            "The book's questions and answers, built into the app so you can read them offline, with a filmed lesson for every question, to watch or listen to. The app remembers where you stopped in each lesson. Save lessons, download them to watch or listen offline, and share any question with a link."
          ]
        },
        {
          "title": "Where the content comes from",
          "body": [
            "The text is Sheikh Hafiz ibn Ahmad al-Hakami's book A'lam al-Sunnah al-Manshurah, and the explanations are by Sheikh Ibrahim Rafiq."
          ]
        },
        {
          "title": "Who makes it",
          "body": [
            "Islam in 200 Q&A is made by EasyBooks. It's free, has no ads and works without an account.",
            "Follow EasyBooks on [Telegram](https://t.me/ieasybooks), [YouTube](https://youtube.com/@ieasybooks), [X](https://x.com/iieasybooks), [Facebook](https://fb.com/ieasybooks) and [GitHub](https://github.com/ieasybooks)."
          ]
        }
      ]
    }
  },
  "privacy": {
    "ar": {
      "label": "سياسة الخصوصية",
      "title": "سياسة الخصوصية",
      "updated": "آخر تحديث: ٣ ديسمبر ٢٠٢٦",
      "lead": "تبيّن هذه السياسة كيف نتعامل مع المعلومات في تطبيق «الإسلام في ٢٠٠ سؤال وجواب» على iOS وAndroid وموقع islam200qa.ieasybooks.com. التطبيق من تطوير الكتب المُيسّرة، ويمكنك استخدامه دون حساب.",
      "sections": [
        {
          "title": "ما يُحفظ على جهازك",
          "body": [
            "يحفظ التطبيق على جهازك، أو في متصفحك عند استخدام الموقع، الدروس التي حفظتها، وما شاهدته منها وأين توقفت، واختياراتك في الإعدادات. وتُحفظ عليه كذلك الدروس التي تنزّلها في التطبيق لتشاهدها أو تسمعها دون اتصال.",
            "ولا يُرسَل شيء من ذلك إلينا، ويمكنك حذفه بمسح بيانات التطبيق أو الموقع."
          ]
        },
        {
          "title": "الإعلانات والإحصاءات",
          "body": [
            "لا يعرض التطبيق إعلانات، ولا يتتبّعك في التطبيقات أو المواقع الأخرى. ويجمع موقع islam200qa.ieasybooks.com إحصاءات إجمالية عن زياراته وسرعة تحميل صفحاته، دون استخدام ملفات تعريف الارتباط. ولا نبيع أي بيانات، ولا نستخدمها لأغراض إعلانية."
          ]
        },
        {
          "title": "الأذونات",
          "body": [
            "لا يطلب التطبيق إذن الوصول إلى موقعك الجغرافي أو الكاميرا أو الميكروفون أو جهات الاتصال."
          ]
        },
        {
          "title": "التواصل وطلبات الخصوصية",
          "body": [
            "إذا راسلتنا، نتلقى ما ترسله إلينا، كاسمك وبريدك الإلكتروني ونص رسالتك، ولا نستخدمه إلا للرد عليك. ولأي سؤال عن الخصوصية، أو لطلب حذف رسائلك، راسلنا على [easybooksdev@gmail.com](mailto:easybooksdev@gmail.com)."
          ]
        },
        {
          "title": "تحديثات هذه السياسة",
          "body": [
            "ننشر في هذه الصفحة النسخة الحالية من هذه السياسة، مع تاريخ آخر تحديث لها."
          ]
        }
      ]
    },
    "en": {
      "label": "Privacy policy",
      "title": "Privacy policy",
      "updated": "Last updated: 3 December 2026",
      "lead": "This policy explains how the Islam in 200 Q&A app for iOS and Android and the islam200qa.ieasybooks.com website handle information. Islam in 200 Q&A is made by EasyBooks, and you can use it without an account.",
      "sections": [
        {
          "title": "Information stored on your device",
          "body": [
            "Islam in 200 Q&A saves on your device, or in your browser on the website, the lessons you've saved, which lessons you've watched and where you stopped, and your choices in its settings. Lessons you download in the app are stored on your device too, so you can watch or listen to them offline.",
            "None of this is sent to us, and you can remove it by clearing the app's or the site's data."
          ]
        },
        {
          "title": "Advertising and analytics",
          "body": [
            "Islam in 200 Q&A has no ads and doesn't track you across apps or websites. The islam200qa.ieasybooks.com website keeps aggregate statistics on its visits and loading speed, without cookies. We don't sell any data or use it for advertising."
          ]
        },
        {
          "title": "Permissions",
          "body": [
            "Islam in 200 Q&A doesn't ask for access to your location, camera, microphone or contacts."
          ]
        },
        {
          "title": "Contact and privacy requests",
          "body": [
            "If you write to us, we receive what you send, such as your name, email address and message, and use it only to reply to you. To ask about privacy, or to have your messages deleted, email [easybooksdev@gmail.com](mailto:easybooksdev@gmail.com)."
          ]
        },
        {
          "title": "Changes to this policy",
          "body": [
            "We publish the current version of this policy, and the date it was last updated, on this page."
          ]
        }
      ]
    }
  },
  "terms": {
    "ar": {
      "label": "شروط الاستخدام",
      "title": "شروط الاستخدام",
      "updated": "آخر تحديث: ٢٠ نوفمبر ٢٠٢٦",
      "lead": "تنظّم هذه الشروط استخدامك لتطبيق «الإسلام في ٢٠٠ سؤال وجواب» على iOS وAndroid وموقع islam200qa.ieasybooks.com، ويُعدّ استخدامك له موافقةً عليها. التطبيق من تطوير الكتب المُيسّرة، وهو مجاني.",
      "sections": [
        {
          "title": "استخدام «الإسلام في ٢٠٠ سؤال وجواب»",
          "body": [
            "استخدم التطبيق استخدامًا مشروعًا ولائقًا، ولا تحاول تعطيله، أو الوصول إلى أجزاء غير مسموح لك بها، أو إرسال طلبات كثيرة تُبطئه على المستخدمين الآخرين."
          ]
        },
        {
          "title": "المحتوى والحقوق",
          "body": [
            "ينسب التطبيق الكتاب إلى مؤلفه الشيخ حافظ بن أحمد الحكمي، والشرح إلى الشيخ إبراهيم رفيق. وتبقى الحقوق كلها لأصحابها، ولا يدّعي التطبيق ملكية شيء منها.",
            "إذا كنت صاحب حق في مادة يعرضها التطبيق، وأردت تصحيحها أو تعديل نسبتها أو حذفها، فراسلنا على [easybooksdev@gmail.com](mailto:easybooksdev@gmail.com)، وأرفق رابطها وبيّن صلتك بها. ونحن نراجع كل طلب ونتخذ الإجراء المناسب."
          ]
        },
        {
          "title": "الدقة والتوافر",
          "body": [
            "يُقدَّم التطبيق مجانًا و«كما هو»، دون ضمانات من أي نوع. وقد يتغير محتواه أو يصبح غير متاح أو تقع فيه أخطاء، ولا نضمن أن يعمل دائمًا أو يخلو من الأعطال. وإن وجدت خطأ، فنرجو أن تبلغنا به."
          ]
        },
        {
          "title": "حدود المسؤولية",
          "body": [
            "في حدود ما يسمح به القانون، لا تتحمل الكتب المُيسّرة أي مسؤولية عن خسارة أو ضرر ينشأ عن استخدام التطبيق أو محتواه، أو عن تعذّر استخدامهما."
          ]
        },
        {
          "title": "تحديثات هذه الشروط",
          "body": [
            "قد نحدّث هذه الشروط من حين لآخر، وننشر نسختها الحالية في هذه الصفحة مع تاريخ آخر تحديث. واستمرارك في استخدام التطبيق بعد التحديث يعني قبولك للشروط المحدّثة."
          ]
        },
        {
          "title": "التواصل",
          "body": [
            "لأي سؤال عن هذه الشروط، راسلنا على [easybooksdev@gmail.com](mailto:easybooksdev@gmail.com)."
          ]
        }
      ]
    },
    "en": {
      "label": "Terms of use",
      "title": "Terms of use",
      "updated": "Last updated: 20 November 2026",
      "lead": "These terms cover your use of the Islam in 200 Q&A app for iOS and Android and the islam200qa.ieasybooks.com website. By using Islam in 200 Q&A, you agree to them. Islam in 200 Q&A is made by EasyBooks and is free.",
      "sections": [
        {
          "title": "Using Islam in 200 Q&A",
          "body": [
            "Use Islam in 200 Q&A lawfully and respectfully. Don't disrupt it, try to get into parts of it you aren't allowed to reach, or send it so many requests that it slows down for others."
          ]
        },
        {
          "title": "Content and rights",
          "body": [
            "Islam in 200 Q&A credits the book to Sheikh Hafiz ibn Ahmad al-Hakami and the explanations to Sheikh Ibrahim Rafiq. Their rights stay with their owners, and Islam in 200 Q&A claims no ownership of them.",
            "If you own rights in something Islam in 200 Q&A shows and want it corrected, credited differently or removed, email [easybooksdev@gmail.com](mailto:easybooksdev@gmail.com) with a link to it and your relationship to it. We review every request and act on it."
          ]
        },
        {
          "title": "Accuracy and availability",
          "body": [
            "Islam in 200 Q&A is provided free and as is, without warranties of any kind. Its content may change, become unavailable or contain mistakes, and we don't guarantee that it will always work or be free of errors. If you find a mistake, please report it."
          ]
        },
        {
          "title": "Limitation of liability",
          "body": [
            "As far as the law allows, EasyBooks isn't liable for any loss or damage arising from using, or being unable to use, Islam in 200 Q&A or its content."
          ]
        },
        {
          "title": "Changes to these terms",
          "body": [
            "We may update these terms. We publish the current version here, with the date it was last updated. Continuing to use Islam in 200 Q&A after an update means you accept it."
          ]
        },
        {
          "title": "Contact",
          "body": [
            "For questions about these terms, email [easybooksdev@gmail.com](mailto:easybooksdev@gmail.com)."
          ]
        }
      ]
    }
  },
  "support": {
    "ar": {
      "label": "التواصل والدعم",
      "title": "التواصل والدعم",
      "updated": null,
      "lead": "«الإسلام في ٢٠٠ سؤال وجواب» من تطوير الكتب المُيسّرة. لأي سؤال أو اقتراح، أو للإبلاغ عن مشكلة أو خطأ، تواصل معنا.",
      "sections": [
        {
          "title": "راسلنا",
          "body": [
            "بريدنا الإلكتروني للأسئلة والدعم وطلبات الخصوصية: [easybooksdev@gmail.com](mailto:easybooksdev@gmail.com). ويمكنك كذلك [فتح بلاغ على GitHub](https://github.com/ieasybooks/islam200qa/issues)، وهو علني، فلا تضع فيه معلومات شخصية."
          ]
        },
        {
          "title": "الإبلاغ عن مشكلة",
          "body": [
            "إن كانت ملاحظتك عن شيء محدد في التطبيق، فأرسل رابطه أو أخبرنا بمكانه. وإن كانت المشكلة في عمل التطبيق أو الموقع، فاذكر نوع جهازك، وإصدار نظام تشغيله، وإصدار التطبيق، وما حدث قبل ظهورها. ولا ترسل إلينا كلمات مرور أو أي معلومات حساسة."
          ]
        },
        {
          "title": "المحتوى والحقوق",
          "body": [
            "إذا كنت صاحب حق في مادة يعرضها التطبيق، فراجع قسم «المحتوى والحقوق» في [شروط الاستخدام](/terms)، أو راسلنا."
          ]
        },
        {
          "title": "الخصوصية",
          "body": [
            "يمكنك استخدام التطبيق دون حساب، وهو لا يتتبّعك في التطبيقات أو المواقع الأخرى. ولمعرفة كيف نتعامل مع المعلومات، أو لتقديم طلب يتعلق بالخصوصية، راجع [سياسة الخصوصية](/privacy)."
          ]
        }
      ]
    },
    "en": {
      "label": "Contact & support",
      "title": "Contact & support",
      "updated": null,
      "lead": "Islam in 200 Q&A is made by EasyBooks. For questions and suggestions, or to report a problem or a mistake, contact us.",
      "sections": [
        {
          "title": "Email us",
          "body": [
            "Our address for questions, support and privacy requests: [easybooksdev@gmail.com](mailto:easybooksdev@gmail.com). You can also [open an issue on GitHub](https://github.com/ieasybooks/islam200qa/issues); it's public, so keep personal information out of it."
          ]
        },
        {
          "title": "Reporting a problem",
          "body": [
            "If it's about something specific in Islam in 200 Q&A, send its link or tell us where to find it. If it's about the app or the website, include your device, its operating system version, Islam in 200 Q&A's version and what happened before it. Don't send passwords or sensitive information."
          ]
        },
        {
          "title": "Content and rights",
          "body": [
            "If you own rights in something Islam in 200 Q&A shows, see “Content and rights” in [the terms of use](/en/terms), or email us."
          ]
        },
        {
          "title": "Privacy",
          "body": [
            "Islam in 200 Q&A works without an account and doesn't track you across apps or websites. For how we handle information, or for a privacy request, see [the privacy policy](/en/privacy)."
          ]
        }
      ]
    }
  }
};

/** A paragraph's runs of text, each a link when it has an address. */
export function runs(paragraph: string): { text: string; href?: string }[] {
  const out: { text: string; href?: string }[] = [];
  let at = 0;
  for (const m of paragraph.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    if (m.index > at) out.push({ text: paragraph.slice(at, m.index) });
    out.push({ text: m[1]!, href: m[2]! });
    at = m.index + m[0].length;
  }
  if (at < paragraph.length) out.push({ text: paragraph.slice(at) });
  return out;
}
