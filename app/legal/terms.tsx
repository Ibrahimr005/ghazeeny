import { LegalScreen } from '@/components/LegalScreen';
import { TERMS_OF_SERVICE } from '@/constants/legal';

export default function Terms() {
  return <LegalScreen title="Terms of Service" body={TERMS_OF_SERVICE} />;
}
