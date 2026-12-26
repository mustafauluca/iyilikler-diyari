import { useEffect, useState } from 'react';
import { getActiveQualityProfile, QualityPhysicsProfile } from '../engine/qualitySettingsLogic';

export function useQualityProfile(): QualityPhysicsProfile {
  const [profile, setProfile] = useState<QualityPhysicsProfile>(() => getActiveQualityProfile());

  useEffect(() => {
    const refresh = () => setProfile(getActiveQualityProfile());
    window.addEventListener('iyilikler:settings-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('iyilikler:settings-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return profile;
}
