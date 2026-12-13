import { Bagel_Fat_One, Black_And_White_Picture, Black_Han_Sans, Gowun_Batang, Gowun_Dodum, Jua, Orbit, Song_Myung } from "next/font/google";
import localFont from "next/font/local";
import { cx } from "@/lib/format";

/*
 * 포스터 제목 글꼴 (src/lib/title-fonts.ts의 키와 짝). 한글 글꼴이라 미리 받지 않고(preload: false),
 * 실제 쓰인 글꼴만 받는다. 추가 서체의 출처와 라이선스는 public/title-fonts-OFL.txt에 있다.
 */
const watermelonSalad = localFont({ src: "./fonts/EF_watermelonSalad.woff", variable: "--font-t-watermelon-salad", display: "swap", preload: false });
const orbit = Orbit({ weight: "400", variable: "--font-t-orbit", display: "swap", preload: false });
const jua = Jua({ weight: "400", variable: "--font-t-jua", display: "swap", preload: false });
const songMyung = Song_Myung({ weight: "400", variable: "--font-t-song-myung", display: "swap" }); // 서브셋이 없어 원래 미리 받지 않는다
const bagelFatOne = Bagel_Fat_One({ weight: "400", variable: "--font-t-bagel-fat-one", display: "swap", preload: false });
const gowunDodum = Gowun_Dodum({ weight: "400", variable: "--font-t-gowun-dodum", display: "swap", preload: false });
const gowunBatang = Gowun_Batang({ weight: "700", variable: "--font-t-gowun-batang", display: "swap", preload: false });
const blackHanSans = Black_Han_Sans({ weight: "400", variable: "--font-t-black-han-sans", display: "swap", preload: false });
const blackAndWhitePicture = Black_And_White_Picture({ weight: "400", variable: "--font-t-black-and-white-picture", display: "swap", preload: false });
const gothicA1 = localFont({ src: "./fonts/title/gothic-a1.woff2", weight: "800", variable: "--font-t-gothic-a1", display: "swap", preload: false });
const ibmPlexSansKR = localFont({ src: "./fonts/title/ibm-plex-sans-kr.woff2", weight: "700", variable: "--font-t-ibm-plex-sans-kr", display: "swap", preload: false });
const nanumGothic = localFont({ src: "./fonts/title/nanum-gothic.woff2", weight: "800", variable: "--font-t-nanum-gothic", display: "swap", preload: false });
const nanumGothicCoding = localFont({ src: "./fonts/title/nanum-gothic-coding.woff2", weight: "700", variable: "--font-t-nanum-gothic-coding", display: "swap", preload: false });
const sunflower = localFont({ src: "./fonts/title/sunflower.woff2", weight: "700", variable: "--font-t-sunflower", display: "swap", preload: false });
const doHyeon = localFont({ src: "./fonts/title/do-hyeon.woff2", weight: "400", variable: "--font-t-do-hyeon", display: "swap", preload: false });
const gasoekOne = localFont({ src: "./fonts/title/gasoek-one.woff2", weight: "400", variable: "--font-t-gasoek-one", display: "swap", preload: false });
const gugi = localFont({ src: "./fonts/title/gugi.woff2", weight: "400", variable: "--font-t-gugi", display: "swap", preload: false });
const moiraiOne = localFont({ src: "./fonts/title/moirai-one.woff2", weight: "400", variable: "--font-t-moirai-one", display: "swap", preload: false });
const kirangHaerang = localFont({ src: "./fonts/title/kirang-haerang.woff2", weight: "400", variable: "--font-t-kirang-haerang", display: "swap", preload: false });
const stylish = localFont({ src: "./fonts/title/stylish.woff2", weight: "400", variable: "--font-t-stylish", display: "swap", preload: false });
const nanumMyeongjo = localFont({ src: "./fonts/title/nanum-myeongjo.woff2", weight: "800", variable: "--font-t-nanum-myeongjo", display: "swap", preload: false });
const hahmlet = localFont({ src: "./fonts/title/hahmlet.woff2", weight: "100 900", variable: "--font-t-hahmlet", display: "swap", preload: false });
const diphylleia = localFont({ src: "./fonts/title/diphylleia.woff2", weight: "400", variable: "--font-t-diphylleia", display: "swap", preload: false });
const yeonSung = localFont({ src: "./fonts/title/yeon-sung.woff2", weight: "400", variable: "--font-t-yeon-sung", display: "swap", preload: false });
const dongle = localFont({ src: "./fonts/title/dongle.woff2", weight: "700", variable: "--font-t-dongle", display: "swap", preload: false });
const cuteFont = localFont({ src: "./fonts/title/cute-font.woff2", weight: "400", variable: "--font-t-cute-font", display: "swap", preload: false });
const gamjaFlower = localFont({ src: "./fonts/title/gamja-flower.woff2", weight: "400", variable: "--font-t-gamja-flower", display: "swap", preload: false });
const singleDay = localFont({ src: "./fonts/title/single-day.woff2", weight: "400", variable: "--font-t-single-day", display: "swap", preload: false });
const gaegu = localFont({ src: "./fonts/title/gaegu.woff2", weight: "700", variable: "--font-t-gaegu", display: "swap", preload: false });
const nanumPenScript = localFont({ src: "./fonts/title/nanum-pen-script.woff2", weight: "400", variable: "--font-t-nanum-pen-script", display: "swap", preload: false });
const nanumBrushScript = localFont({ src: "./fonts/title/nanum-brush-script.woff2", weight: "400", variable: "--font-t-nanum-brush-script", display: "swap", preload: false });
const hiMelody = localFont({ src: "./fonts/title/hi-melody.woff2", weight: "400", variable: "--font-t-hi-melody", display: "swap", preload: false });
const poorStory = localFont({ src: "./fonts/title/poor-story.woff2", weight: "400", variable: "--font-t-poor-story", display: "swap", preload: false });
const dokdo = localFont({ src: "./fonts/title/dokdo.woff2", weight: "400", variable: "--font-t-dokdo", display: "swap", preload: false });
const eastSeaDokdo = localFont({ src: "./fonts/title/east-sea-dokdo.woff2", weight: "400", variable: "--font-t-east-sea-dokdo", display: "swap", preload: false });

export const titleFontVariables = cx(
  watermelonSalad.variable, orbit.variable, jua.variable, songMyung.variable, bagelFatOne.variable,
  gowunDodum.variable, gowunBatang.variable, blackHanSans.variable, blackAndWhitePicture.variable,
  gothicA1.variable, ibmPlexSansKR.variable, nanumGothic.variable, nanumGothicCoding.variable, sunflower.variable,
  doHyeon.variable, gasoekOne.variable, gugi.variable, moiraiOne.variable, kirangHaerang.variable,
  stylish.variable, nanumMyeongjo.variable, hahmlet.variable, diphylleia.variable, yeonSung.variable,
  dongle.variable, cuteFont.variable, gamjaFlower.variable, singleDay.variable, gaegu.variable,
  nanumPenScript.variable, nanumBrushScript.variable, hiMelody.variable, poorStory.variable, dokdo.variable,
  eastSeaDokdo.variable,
);
