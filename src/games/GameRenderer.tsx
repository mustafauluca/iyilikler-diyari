import React from 'react';
import { GameEngineId } from '../engine/hybridInputLogic';
import { HicretGame } from './01_hicret/HicretGame';
import { MuezzaGame } from './02_muezza/MuezzaGame';
import { KitmirGame } from './03_kitmir/KitmirGame';
import { AbdestGame } from './04_abdest/AbdestGame';
import { ZekaGames } from './05_zeka/ZekaGames';
import { SartlarGame } from './06_sartlar/SartlarGame';
import { EbabilGame } from './arcade/EbabilGame';
import { SahiTopuGame } from './arcade/SahiTopuGame';
import { YunusDenizGame } from './arcade/YunusDenizGame';
import {
  BedirGame,
  UhudGame,
  KizildenizGame,
} from './arcade/HistoryPackGames';
import {
  MedinePostacisiGame,
  BeytulhikmeGame,
  VahaKoruyuculariGame,
  HezarfenGame,
  CiniCezeriGame,
} from './arcade/CulturePackGames';
import { EndulusAlchemyGame } from './alchemy/EndulusAlchemyGame';
import { KabeGezgin3DGame } from './kabe3d/KabeGezgin3DGame';
import { MekkeFetih3DGame } from './mekke3d/MekkeFetih3DGame';
import { SaglikliKosu3DGame } from './saglik3d/SaglikliKosu3DGame';
import { TavafMacerasiGame } from './tavaf3d/TavafMacerasiGame';
import { HarfBubletGame } from './arcade/HarfBubletGame';
import { KediSudokuGame } from './puzzle/KediSudokuGame';
import { KelimeAvcisiGame } from './puzzle/KelimeAvcisiGame';
import { BlokMozaikGame } from './puzzle/BlokMozaikGame';

interface GameRendererProps {
  engineId: GameEngineId;
  variant?: string;
  onBackToMenu: () => void;
  onAddStars: (count: number) => void;
}

export const GameRenderer: React.FC<GameRendererProps> = ({
  engineId,
  variant,
  onBackToMenu,
  onAddStars,
}) => {
  switch (engineId) {
    case 'arcade_ebabil':
      return <EbabilGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_sahi_topu':
      return <SahiTopuGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_bedir':
      return <BedirGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_uhud':
      return <UhudGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_mekke_fethi':
      return <MekkeFetih3DGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_tavaf_yardimcisi':
      return <KabeGezgin3DGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_kizildeniz':
      return <KizildenizGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_yunus':
      return <YunusDenizGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_medine_postacisi':
      return <MedinePostacisiGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_endulus':
      return <EndulusAlchemyGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_beytulhikme':
      return <BeytulhikmeGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_vaha':
      return <VahaKoruyuculariGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_hezarfen':
      return <HezarfenGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_cini_cezeri':
      return <CiniCezeriGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_kedi_sudoku':
      return <KediSudokuGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_harf_bublet':
      return <HarfBubletGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_kelime_avcisi':
      return <KelimeAvcisiGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'arcade_blok_mozaik':
      return <BlokMozaikGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case '01_hicret':
      return <HicretGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case '02_muezza':
      return <MuezzaGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} variant={variant} />;
    case '03_kitmir':
      return <KitmirGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case '04_abdest':
      return <AbdestGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} variant={variant} />;
    case '05_zeka':
      return <ZekaGames onBackToMenu={onBackToMenu} onAddStars={onAddStars} variant={variant} />;
    case 'tavaf_macerasi':
      return <TavafMacerasiGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case 'saglikli_kosu':
      return <SaglikliKosu3DGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} />;
    case '06_sartlar':
    default:
      return <SartlarGame onBackToMenu={onBackToMenu} onAddStars={onAddStars} variant={variant} />;
  }
};
