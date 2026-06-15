// Legal + safety copy for Ghazeeny.
//
// These are rendered in-app (app/legal/*) and the same text should be hosted at
// a public URL for the App Store / Play Console listings. Update CONTACT_EMAIL
// and EFFECTIVE_DATE before submitting, and have the policy reviewed if you
// operate in a jurisdiction with specific health-data requirements.

export const CONTACT_EMAIL = 'support@ghazeeny.app';
export const EFFECTIVE_DATE = 'August 1, 2026';

export const MEDICAL_DISCLAIMER_SHORT =
  'Ghazeeny provides general nutrition information and AI-generated suggestions for educational purposes only. It is not medical advice and is not a substitute for a doctor or licensed dietitian. Always consult a qualified professional before changing your diet, especially if you are pregnant, nursing, under 18, or have a medical condition such as diabetes, high blood pressure, or heart or kidney disease.';

export const PRIVACY_POLICY = `Privacy Policy

Effective date: ${EFFECTIVE_DATE}

Ghazeeny ("we", "us") helps you plan meals and track nutrition. This policy explains what we collect, why, and your choices.

1. Information we collect
- Account data: your email address and an encrypted password (managed by our authentication provider; we never store plain-text passwords).
- Profile data you provide: name, age, gender, height, weight, target weight, activity level, goal, and any health conditions you choose to enter.
- Usage data you create in the app: weekly check-ins and measurements, meal plans, food logs, chat messages with the assistant, and food preferences.
- Technical data needed to run the service, such as request timestamps used for rate limiting.

2. How we use your information
- To create your account and keep you signed in.
- To calculate calorie/macro targets and generate personalized meal plans and suggestions.
- To power the in-app nutrition assistant and remember your preferences.
- To protect the service from abuse (rate limiting) and to operate, maintain, and improve the app.

3. AI processing and third parties
To generate meal plans, parse food logs, and answer chat messages, the text you submit (and relevant profile context) is sent to third-party AI providers (Groq and/or Anthropic) and our backend provider (Supabase) for processing. These providers process the data to return a response. We do not sell your personal data, and we do not use your data for advertising.

4. Data storage and security
Your data is stored with our backend provider (Supabase) and protected by row-level security so that each account can access only its own data. We use industry-standard encryption in transit. No method of transmission or storage is 100% secure.

5. Data retention and deletion
We keep your data for as long as your account exists. You can permanently delete your account and all associated data at any time from Profile → Delete account, or by contacting us at ${CONTACT_EMAIL}. Deletion is immediate and irreversible.

6. Your rights
You may access, correct, export, or delete your personal data. To make a request, email ${CONTACT_EMAIL}.

7. Children
Ghazeeny is not directed to children under 13 (or the minimum age required in your country). Do not use the app if you are under that age.

8. Changes
We may update this policy. Material changes will be reflected by updating the effective date above.

9. Contact
Questions? Email ${CONTACT_EMAIL}.`;

export const TERMS_OF_SERVICE = `Terms of Service

Effective date: ${EFFECTIVE_DATE}

By creating an account or using Ghazeeny, you agree to these terms.

1. The service
Ghazeeny provides general nutrition information, calorie/macro estimates, AI-generated meal plans, and a nutrition assistant focused on Egyptian foods. Content is generated automatically and may be inaccurate or incomplete.

2. Not medical advice
${MEDICAL_DISCLAIMER_SHORT}

3. Your responsibilities
- You are responsible for the accuracy of the information you provide.
- You will use the app for your own personal, non-commercial use.
- You will not misuse, overload, attempt to reverse engineer, or abuse the service.

4. Accounts
You are responsible for keeping your login credentials secure and for activity under your account.

5. Availability
The service is provided "as is" and "as available", on a best-effort basis, with no guarantee of uptime, and may change or be discontinued.

6. Limitation of liability
To the maximum extent permitted by law, we are not liable for any health outcomes, damages, or losses arising from your use of the app or reliance on its content. You use the app at your own risk.

7. Termination
You may stop using the app and delete your account at any time. We may suspend or terminate accounts that violate these terms.

8. Changes
We may update these terms. Continued use after changes means you accept the updated terms.

9. Contact
Questions? Email ${CONTACT_EMAIL}.`;
