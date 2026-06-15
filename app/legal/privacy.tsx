import { LegalScreen } from '@/components/LegalScreen';
import { PRIVACY_POLICY } from '@/constants/legal';

export default function Privacy() {
  return <LegalScreen title="Privacy Policy" body={PRIVACY_POLICY} />;
}
