# פרק 14 הישן · מוטיבים אסלאמיים מתוך המודיעין הגלוי — בארכיון

הוסר מהאתר ב-22.12.2026, בסבב התיקונים של המרצה (מסמך „במ": „פרק 14 - למחוק לגמרי!").
**שום דבר לא נמחק.** כל קובץ יושב כאן באותו נתיב יחסי שהיה לו בפרויקט.

באותו סבב **המספור השתנה**: ציר הזמן (היה 15) הוא עכשיו פרק 14 ב-`/chapter14`, וימי הציון
(היה 16) הם פרק 15 ב-`/chapter15` — נתיבים, תיקיות, מזהי שאלות ומפתחות אחסון. ולכן **השם
`chapter14` בפרויקט החי מתייחס לציר הזמן**, לא לחומר שכאן.

## מה כאן

| נתיב | מה |
|---|---|
| `concept/chapter14/` | ההכרעות, מניפסט הנכסים, ה-prompts, `gen/` (מקורות התמונות), `build-passages.mjs` והשערים |
| `web/src/app/(chapter14)/` | הנתיבים `/chapter14` ו-`/chapter14/practice` של הפרק הישן |
| `web/src/components/Chapter14.tsx`, `Chapter14Practice.tsx` | הפרק והתרגול |
| `web/src/lib/chapter14/` | `passages.json`, `layout.json`, `practice.json`, התקדמות |
| `web/src/styles/chapter14-*.css` | הגיליונות |
| `web/src/lib/exams/banks/ch14.json` | מאגר חדר המבחנים (52 שאלות) |
| `web/public/assets/chapter14/`, `web/public/assets/chapters/ch14.jpg` | הנכסים ותמונת הכרטיס |
| `web/scripts/chapter14-assets.mjs` | גזירת הנכסים |

`web/scripts/chapter14-cut.mjs` **נשאר בפרויקט**: זה כלי החיתוך הכללי (אקוורל מרקע לבן) שגם
פרקים 11, 12 ו-15 (ימי הציון) השתמשו בו. השם היסטורי.

`SOURCE-TEXT.md` של הפרק לא היה במחשב הזה (הוא לא בגיט — חומר מוגבל); אם הוא קיים במחשב השני,
מקומו `archive/chapter14-motifs/concept/chapter14/`.

## להחזיר

אי אפשר פשוט להעתיק חזרה — המספרים 14/15 תפוסים עכשיו. להחזיר = לבחור מספר פנוי (16),
לשנות שם לכל הנתיבים כאן (`chapter14` → `chapter16`, `ch14` → `ch16`, מזהי השאלות
`ch14-q*`), ואז: ענף ב-`ChaptersScreen.tsx` (כלל 74), שורה ב-`chapters-data.ts`, ייבוא ב-
`lib/exams/index.ts`, ו-`npm run topics`.
