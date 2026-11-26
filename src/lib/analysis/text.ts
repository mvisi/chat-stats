const WORD_REGEX = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu;
const PICTOGRAPHIC = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const LINK_REGEX = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi;
const LAUGH_REGEX =
  /\b(?:a?h(?:a|e|i)+h[ahei]*|lo+l+|lmf?a+o+|rofl|xd+|ja(?:ja)+j?|je(?:je)+|kkk+|jsjs+|hihi+|hehe+|mdr+)\b|ахах|хаха|😂|🤣|😹|💀/iu;

// One emoji "sequence": a flag (two regional indicators) or a pictograph with
// optional variation selector / skin tone, chained by zero-width joiners.
const EMOJI_SEQUENCE =
  /\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*)*/gu;

export function extractWords(text: string): string[] {
  return text.match(WORD_REGEX) ?? [];
}

/** Sequence-aware so 👨‍👩‍👧, 👍🏽 and 🇧🇷 each count as one emoji. */
export function extractEmojis(text: string): string[] {
  if (!PICTOGRAPHIC.test(text)) return [];
  const matches = text.match(EMOJI_SEQUENCE) ?? [];
  // Strip variation selectors so ❤️ and ❤ are the same emoji.
  return matches.map((emoji) => (emoji.includes("\uFE0F") ? emoji.replace(/\uFE0F/g, "") : emoji));
}

export function extractLinks(text: string): string[] {
  return text.match(LINK_REGEX) ?? [];
}

export function linkDomain(link: string): string | null {
  try {
    const url = new URL(link.startsWith("http") ? link : `https://${link}`);
    return url.hostname.replace(/^www\./, "").replace(/^m\./, "");
  } catch {
    return null;
  }
}

export function isLaughter(text: string): boolean {
  return LAUGH_REGEX.test(text);
}

export function isQuestion(text: string): boolean {
  return /[?¿؟]\s*$/.test(text) || /\?\s/.test(text);
}

export function isShouting(text: string): boolean {
  // Fast path: any lowercase letter means it isn't shouting.
  if (text.length < 6 || text.toUpperCase() !== text) return false;
  const letters = text.replace(/[^\p{L}]/gu, "");
  return letters.length >= 6 && letters === letters.toUpperCase() && letters !== letters.toLowerCase();
}

export function stripLinks(text: string): string {
  return text.replace(LINK_REGEX, " ");
}

// Compact stopword lists for the most common chat languages. Kept small on
// purpose: chats are informal, so we also drop chat filler ("ok", "yeah").
const STOPWORD_SOURCE = {
  en: "a about above after again against all am an and any are aren't as at be because been before being below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from further had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it it's its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own same shan't she she'd she'll she's should shouldn't so some such than that that's the their theirs them themselves then there there's these they they'd they'll they're they've this those through to too under until up very was wasn't we we'd we'll we're we've were weren't what what's when when's where where's which while who who's whom why why's with won't would wouldn't you you'd you'll you're you've your yours yourself yourselves im dont its ive id youre thats didnt doesnt cant wont isnt ill u ur r ya yeah yes yep yup no nope ok okay okk k kk oh ah uh um hmm hm just like get got go going gonna wanna will also lol haha hahaha omg pls plz thx thanks thank one think know really now well even still much way want need see say said good also back would could should",
  es: "de la que el en y a los del se las por un para con no una su al lo como más pero sus le ya o este sí porque esta entre cuando muy sin sobre también me hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos e esto mí antes algunos qué unos yo otro otras otra él tanto esa estos mucho quienes nada muchos cual poco ella estar estas algunas algo nosotros mi mis tú te ti tu tus ellas nosotras vosotros os mío mía tuyo suyo es soy eres son fue era está estoy estás están q x pq jaja jajaja xq si bueno pues va vale",
  pt: "de a o que e do da em um para é com não uma os no se na por mais as dos como mas foi ao ele das tem à seu sua ou ser quando muito há nos já está eu também só pelo pela até isso ela entre era depois sem mesmo aos ter seus quem nas me esse eles estão você tinha foram essa num nem suas meu às minha têm numa pelos elas havia seja qual será nós tenho lhe deles essas esses pelas este fosse dele tu te vocês vos lhes meus minhas teu tua teus tuas nosso nossa nossos nossas dela delas esta estes estas aquele aquela aqueles aquelas isto aquilo vc tá pra pq kkk né sim",
  fr: "au aux avec ce ces dans de des du elle en et eux il ils je la le les leur lui ma mais me même mes moi mon ne nos notre nous on ou par pas pour qu que qui sa se ses son sur ta te tes toi ton tu un une vos votre vous c d j l à m n s t y été être avoir ai as avons avez ont est suis es sont était ça oui non bon bah ouais cest jai",
  de: "aber alle allem allen aller alles als also am an ander andere auch auf aus bei bin bis bist da damit dann das dass dein deine dem den der des dich die dir doch dort du durch ein eine einem einen einer es etwas für hab habe haben hat hatte ich ihr im in ist ja jetzt kann kein mal man mein meine mich mir mit muss nach nicht noch nur ob oder schon sein sich sie sind so soll um und uns unser von vor war was weil wenn wer wie wir wird wo zu zum zur über ok ne nee",
  it: "ad al allo ai agli all agl alla alle con col coi da dal dallo dai dagli dall dalla dalle di del dello dei degli dell della delle in nel nello nei negli nell nella nelle su sul sullo sui sugli sull sulla sulle per tra contro io tu lui lei noi voi loro mio mia miei mie tuo tua tuoi tue suo sua suoi sue nostro nostra ci vi si che chi cui non più quale quanto quello questo sono sei è siamo siete ho hai ha abbiamo avete hanno e ed o ma se come anche già poi perché cosa sì no il lo la i gli le un uno una mi ti",
  nl: "de en van ik te dat die in een hij het niet zijn is was op aan met als voor had er maar om hem dan zou of wat mijn men dit zo door over ze zich bij ook tot je mij uit der daar haar naar heb hoe heeft hebben deze u want nog zal me zij nu ge geen omdat iets worden toch al waren veel meer doen toen moet ben zonder kan hun dus alles onder ja eens hier wie werd altijd doch wordt wezen kunnen ons zelf tegen na reeds wil kon niets uw iemand geweest andere",
  tr: "acaba ama aslında az bazı belki biri birkaç birşey biz bu çok çünkü da daha de defa diye eğer en gibi hem hep hepsi her hiç için ile ise kez ki kim mı mu mü nasıl ne neden nerde nerede nereye niçin niye o sanki şey siz şu tüm ve veya ya yani ben sen bir var yok",
};

export const STOPWORDS = new Set(
  Object.values(STOPWORD_SOURCE)
    .flatMap((list) => list.split(/\s+/))
    .map((word) => word.toLowerCase()),
);

export function isInterestingWord(word: string): boolean {
  if (word.length < 3 || word.length > 30) return false;
  if (/^\p{N}+$/u.test(word)) return false;
  if (STOPWORDS.has(word)) return false;
  if (/^(?:ha|he|ah|ja|hi|ks|xa)+h?$/.test(word)) return false;
  return true;
}
