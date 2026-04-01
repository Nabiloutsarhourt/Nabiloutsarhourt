export const COLORS = {
  background: '#F9F9F8',
  surface: '#FFFFFF',
  surfaceDark: '#121418',
  primary: '#1A2B4C',
  primaryActive: '#111C32',
  accentAlert: '#D9381E',
  accentPremium: '#D4AF37',
  textPrimary: '#0F1115',
  textSecondary: '#59606D',
  textInverse: '#FFFFFF',
  border: '#E5E6E8',
  borderDark: '#2A2D35',
  success: '#2D8B4E',
  warning: '#E6A817',
  info: '#3B82F6',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
};

export const FONTS = {
  heading: 'PlayfairDisplay_700Bold',
  headingBlack: 'PlayfairDisplay_900Black',
  body: 'Manrope_400Regular',
  bodyMedium: 'Manrope_500Medium',
  bodySemiBold: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
};

export const SUBSCRIPTION_PLANS = {
  basic: { name: 'Basic', price: 9, color: '#59606D' },
  pro: { name: 'Pro', price: 19, color: '#1A2B4C' },
  premium: { name: 'Premium', price: 29, color: '#D4AF37' },
};

export const LANGUAGES = [
  'Français', 'Anglais', 'Espagnol', 'Allemand', 'Italien',
  'Portugais', 'Arabe', 'Chinois', 'Japonais', 'Russe',
  'Turc', 'Polonais', 'Néerlandais', 'Coréen', 'Hindi',
  'LSF (Langue des Signes)',
];

export const SERVICE_TYPES = [
  { id: 'traduction', label: 'Traduction standard', icon: 'file-text' },
  { id: 'assermentee', label: 'Traduction assermentée', icon: 'shield' },
  { id: 'interpretation', label: 'Interprétariat', icon: 'mic' },
  { id: 'guide', label: 'Guide touristique', icon: 'map' },
  { id: 'formateur', label: 'Formateur linguistique', icon: 'book-open' },
  { id: 'lsf', label: 'Langue des Signes (LSF)', icon: 'users' },
];

export const SPECIALTIES = [
  'Juridique', 'Médical', 'Commercial', 'Conférence', 'Technique',
  'Ingénierie', 'Tourisme', 'Diplomatique', 'Finance', 'Audiovisuel',
  'Littéraire', 'Marketing', 'Scientifique', 'Éducation', 'Immobilier',
];

export const DOMAINS = [
  'Affaires', 'Médical', 'Juridique', 'Technique', 'Conférence',
  'Diplomatique', 'Tourisme', 'Éducation', 'Ingénierie', 'Finance',
  'Scientifique', 'Marketing', 'Autre',
];

export const TARGET_AUDIENCES = [
  { id: 'entreprise', label: 'Entreprise', icon: 'briefcase' },
  { id: 'tourisme', label: 'Office de tourisme / Agence', icon: 'compass' },
  { id: 'particulier', label: 'Particulier', icon: 'user' },
];
