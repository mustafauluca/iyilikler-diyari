import { GameEngineId } from '../engine/hybridInputLogic';
import coverEbabil from '../assets/images/cover_ebabil_1796169265040.jpg';
import coverSahiTopu from '../assets/images/cover_sahi_topu_1796169265653.jpg';
import coverMekkeFethi from '../assets/images/cover_mekke_fethi_1796169265883.jpg';
import coverHicret from '../assets/images/cover_hicret_1796169266542.jpg';
import coverTavafMacerasi from '../assets/images/cover_tavaf_macerasi_1796169264927.jpg';
import coverSaglikliKosu from '../assets/images/cover_saglikli_kosu_1796169266302.jpg';

export const GAME_COVER_URLS: Record<GameEngineId, string> = {
  arcade_ebabil: coverEbabil,
  arcade_sahi_topu: coverSahiTopu,
  arcade_bedir: './covers/bedir.svg',
  arcade_uhud: './covers/uhud.svg',
  arcade_mekke_fethi: coverMekkeFethi,
  arcade_tavaf_yardimcisi: './covers/tavaf-yardimcisi.svg',
  arcade_kizildeniz: './covers/kizildeniz.svg',
  arcade_yunus: './covers/yunus.svg',
  arcade_medine_postacisi: './covers/medine-postacisi.svg',
  arcade_endulus: './covers/endulus.svg',
  arcade_beytulhikme: './covers/beytulhikme.svg',
  arcade_vaha: './covers/vaha.svg',
  arcade_hezarfen: './covers/hezarfen.svg',
  arcade_cini_cezeri: './covers/cini-cezeri.svg',
  arcade_kedi_sudoku: './covers/kedi-sudoku.svg',
  arcade_harf_bublet: './covers/harf-bublet.svg',
  arcade_kelime_avcisi: './covers/kelime-avcisi.svg',
  arcade_blok_mozaik: './covers/blok-mozaik.svg',
  '01_hicret': coverHicret,
  '02_muezza': './covers/02_muezza.svg',
  '03_kitmir': './covers/03_kitmir.svg',
  '04_abdest': './covers/04_abdest.svg',
  '05_zeka': './covers/05_zeka.svg',
  '06_sartlar': './covers/06_sartlar.svg',
  tavaf_macerasi: coverTavafMacerasi,
  saglikli_kosu: coverSaglikliKosu,
};

export function getGameCoverUrl(engineId: GameEngineId): string {
  return GAME_COVER_URLS[engineId];
}
