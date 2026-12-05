import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { LinkBox } from "../../components/LinkBox";
import { listGutter, ListRow } from "../../components/ListRow";
import { Page } from "../../components/Page";
import { Poster } from "../../components/Poster";
import { Icon, Mark, Ring } from "../../components/svg";
import { Bar, IconButton, Muted, Txt } from "../../components/ui";
import { ar, clock, countLessons, length, SEP } from "../../lib/ar";
import { CHAPTERS, heading, INTRO, LECTURER, lesson, LESSONS, OUTRO, place, range, seconds, TOTAL_SECONDS, type Chapter, type Lesson } from "../../lib/book";
import { HOME_DESCRIPTION } from "../../lib/meta";
import { Title } from "../../lib/title";
import { Only } from "../../lib/responsive";
import { APP_NAME, chapterPath, lessonPath, SECTIONS } from "../../lib/site";
import { progressOf, totals, useSaved, type Saved } from "../../lib/state";
import { dark, font, text, usePalette } from "../../lib/theme";
import { play } from "../player/controller";

function carryOn(s: Saved): { l: Lesson; fresh: boolean } {
  const last = s.last ? lesson(s.last) : undefined;
  if (!last) return { l: INTRO, fresh: true };
  if (!s.done[last.id]) return { l: last, fresh: false };
  const i = LESSONS.indexOf(last);
  const next = LESSONS.slice(i + 1).find((x) => !s.done[x.id]) ?? LESSONS.find((x) => !s.done[x.id]);
  return next ? { l: next, fresh: !(s.pos[next.id] ?? 0) } : { l: last, fresh: false };
}

export function HomeScreen() {
  const p = usePalette();
  const s = useSaved();
  const { done, seconds: spent } = totals(s);
  return (
    <Page>
      <Title description={HOME_DESCRIPTION} />
      {/* Wide windows have the name and search in the sidebar. */}
      <Only on="phone">
        <View style={styles.top}>
          <Mark height={28} color={p.acc} />
          <Txt style={styles.brand}>{APP_NAME}</Txt>
          <IconButton icon="search" label={SECTIONS.search.title} onPress={() => router.push(SECTIONS.search.path)} />
        </View>
      </Only>
      <Only on="wide">
        <View style={styles.wideTop} />
      </Only>
      <Hero s={s} />
      {done > 0 && (
        <View style={styles.stat}>
          <View style={styles.statRow}>
            <Muted>
              أتممت <Txt style={styles.strong}>{ar(done)}</Txt> من {countLessons(LESSONS.length)}
            </Muted>
            <Muted>
              شاهدت {length(spent)} من {length(TOTAL_SECONDS)}
            </Muted>
          </View>
          <Bar value={done / LESSONS.length} />
        </View>
      )}
      <View style={styles.sec}>
        <View style={styles.fill}>
          <Txt accessibilityRole="header" style={styles.secTitle}>
            فهرس الكتاب
          </Txt>
          {done === 0 && (
            <Muted>
              {ar(CHAPTERS.length)} أبواب ومقدمة وخاتمة{SEP}{countLessons(LESSONS.length)}{SEP}{length(TOTAL_SECONDS)}
            </Muted>
          )}
        </View>
      </View>
      <View style={[listGutter, styles.list]}>
        <LessonEntry l={INTRO} s={s} />
        {CHAPTERS.map((c) => (
          <ChapterRow key={c.id} c={c} s={s} />
        ))}
        <LessonEntry l={OUTRO} s={s} />
      </View>
    </Page>
  );
}

function Hero({ s }: { s: Saved }) {
  const { l, fresh } = carryOn(s);
  const pos = s.pos[l.id] ?? 0;
  return (
    // The card opens the lesson; play, over its corner, plays it too. It sits beside the link, not
    // in it: a link can't hold a button.
    <View style={styles.hero}>
      <LinkBox href={lessonPath(l.id)} push outer={FILL} style={styles.fill} active={{ opacity: 0.88 }}>
        <Poster id={l.id} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={["rgba(12,9,7,0)", "rgba(12,9,7,0.4)", "rgba(12,9,7,0.94)"]} locations={[0.2, 0.45, 0.9]} style={StyleSheet.absoluteFill} />
        <View style={styles.heroIn}>
          <Txt style={styles.kick}>{fresh ? (l === INTRO ? "ابدأ من هنا" : "الدرس التالي") : s.mode === "listen" ? "تابع الاستماع" : "تابع المشاهدة"}</Txt>
          <Txt style={styles.heroTitle} numberOfLines={2}>
            {heading(l)}
          </Txt>
          <Txt style={styles.heroSub} numberOfLines={1}>
            {place(l) ?? `${LECTURER}${SEP}${clock(l.dur)}`}
          </Txt>
          {!fresh && (
            <>
              <Bar value={pos / l.dur} track={dark.track} color={dark.lamp} />
              <View style={styles.heroMeta}>
                <Txt style={styles.heroMetaText}>
                  {clock(pos)} من {clock(l.dur)}
                </Txt>
                <Txt style={styles.heroMetaText}>بقي {clock(l.dur - pos)}</Txt>
              </View>
            </>
          )}
        </View>
      </LinkBox>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="تشغيل"
        onPress={() => {
          play(l.id);
          router.push(lessonPath(l.id));
        }}
        style={({ pressed }) => [styles.heroPlay, pressed && { opacity: 0.8 }]}
      >
        <Icon name="play" size={20} color={dark.onLamp} />
      </Pressable>
    </View>
  );
}

const FILL = { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 } as const;

function LessonEntry({ l, s }: { l: Lesson; s: Saved }) {
  return (
    <ListRow lead={<Progress value={progressOf(s, l)} />} href={lessonPath(l.id)}>
      <Txt style={styles.rowTitle}>{l.label}</Txt>
      <Muted>
        {countLessons(1)}{SEP}{clock(l.dur)}
      </Muted>
    </ListRow>
  );
}

function ChapterRow({ c, s }: { c: Chapter; s: Saved }) {
  const n = c.lessons.length;
  const done = c.lessons.filter((id) => s.done[id]).length;
  const progress = c.lessons.reduce((sum, id) => sum + progressOf(s, lesson(id)!), 0) / n;
  const current = !!s.last && c.lessons.includes(s.last) && !s.done[s.last];
  return (
    <ListRow current={current} lead={<Progress value={progress} />} href={chapterPath(c.id)} end={<Muted style={styles.range}>{range(c)}</Muted>}>
      <Txt style={styles.rowTitle}>{c.title}</Txt>
      <Muted>
        {done > 0 && done < n ? `${ar(done)} من ${countLessons(n)}` : countLessons(n)}{SEP}{length(seconds(c.lessons))}
      </Muted>
    </ListRow>
  );
}

/** A ring that fills as lessons are watched, closed around a check once they all are. */
function Progress({ value }: { value: number }) {
  const p = usePalette();
  const ring = <Ring size={32} value={Math.min(1, value)} track={p.track} color={p.acc} />;
  if (value < 1) return ring;
  return (
    <View style={styles.doneRing}>
      {ring}
      <View style={styles.doneCheck}>
        <Icon name="check" size={16} color={p.acc} stroke={2.2} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingStart: 20, paddingEnd: 8, paddingTop: 8, paddingBottom: 16 },
  wideTop: { height: 24 },
  brand: { flex: 1, fontFamily: font.uiBold, ...text.lead },
  hero: { marginHorizontal: 16, aspectRatio: 16 / 11, maxHeight: 420, borderRadius: 16, overflow: "hidden", backgroundColor: dark.card },
  heroPlay: { position: "absolute", top: 16, end: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: dark.lamp, alignItems: "center", justifyContent: "center" },
  heroIn: { position: "absolute", start: 20, end: 20, bottom: 20 },
  kick: { fontFamily: font.uiMedium, ...text.caption, color: dark.lamp },
  heroTitle: { fontFamily: font.uiBold, ...text.title, color: dark.ink, marginTop: 4 },
  heroSub: { ...text.caption, color: dark.ink2, marginBottom: 12 },
  heroMeta: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  heroMetaText: { ...text.tiny, color: dark.ink3 },
  stat: { marginHorizontal: 20, marginTop: 20, gap: 8 },
  statRow: { flexDirection: "row", justifyContent: "space-between" },
  strong: { fontFamily: font.uiMedium, ...text.caption },
  sec: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: 12, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 8 },
  secTitle: { fontFamily: font.uiMedium, ...text.lead },
  list: { paddingBottom: 16 },
  rowTitle: { fontFamily: font.uiMedium },
  range: { fontFamily: font.uiMedium, lineHeight: 24 },
  doneRing: { width: 32, height: 32 },
  doneCheck: { position: "absolute", top: 0, bottom: 0, start: 0, end: 0, alignItems: "center", justifyContent: "center" },
});
