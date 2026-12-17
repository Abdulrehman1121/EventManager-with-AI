import React from 'react';
import {
  Heart,
  Cake,
  Briefcase,
  Moon,
  Shield,
  Baby,
  Sparkles,
  Store,
  Building2,
  UtensilsCrossed,
  Shirt,
  Flower2,
  Camera,
  Armchair,
  Car,
  Brush,
  Music,
  Users,
  Feather,
  Calendar,
  Layers,
  Gem,
  MailOpen,
  Gift,
  Tent,
  QrCode,
} from 'lucide-react';

interface CategoryIconProps {
  id: string;
  className?: string;
}

export default function CategoryIcon({ id, className = 'w-4 h-4' }: CategoryIconProps) {
  const norm = id.toLowerCase();

  // Event Categories
  if (norm.includes('wedding') || norm.includes('barat') || norm.includes('walima') || norm.includes('mehndi') || norm.includes('nikkah')) {
    return <Heart className={className} />;
  }
  if (norm.includes('birthday') || norm === 'celebrations') {
    return <Cake className={className} />;
  }
  if (norm.includes('corporate') || norm.includes('conference') || norm === 'corporate_services') {
    return <Briefcase className={className} />;
  }
  if (norm.includes('religious') || norm.includes('milad') || norm.includes('quran') || norm === 'religious_services') {
    return <Moon className={className} />;
  }
  if (norm.includes('funeral') || norm.includes('janazah') || norm.includes('soyem') || norm === 'funeral_service') {
    return <Feather className={className} />;
  }
  if (norm.includes('aqeeqah') || norm.includes('baby')) {
    return <Baby className={className} />;
  }
  if (norm.includes('anniversary')) {
    return <Sparkles className={className} />;
  }
  if (norm.includes('exhibition') || norm.includes('expo')) {
    return <Store className={className} />;
  }
  if (norm.includes('family') || norm.includes('gathering') || norm.includes('dawat')) {
    return <Users className={className} />;
  }

  // Service Types / 21 Taxonomy Categories
  if (norm === 'venue' || norm.includes('marquee') || norm.includes('hall')) {
    return <Building2 className={className} />;
  }
  if (norm === 'catering' || norm.includes('degh') || norm.includes('biryani') || norm.includes('food')) {
    return <UtensilsCrossed className={className} />;
  }
  if (norm === 'dress' || norm.includes('attire') || norm.includes('lehenga') || norm.includes('sherwani')) {
    return <Shirt className={className} />;
  }
  if (norm === 'decor' || norm.includes('flower') || norm.includes('stage')) {
    return <Flower2 className={className} />;
  }
  if (norm === 'photography' || norm.includes('photo') || norm.includes('drone')) {
    return <Camera className={className} />;
  }
  if (norm === 'furniture' || norm.includes('shamiana') || norm.includes('chair') || norm.includes('tent')) {
    return <Armchair className={className} />;
  }
  if (norm === 'transport' || norm.includes('car') || norm.includes('mercedes')) {
    return <Car className={className} />;
  }
  if (norm === 'salon' || norm.includes('makeup')) {
    return <Brush className={className} />;
  }
  if (norm === 'sound' || norm.includes('qawwali') || norm.includes('dj') || norm.includes('audio')) {
    return <Music className={className} />;
  }
  if (norm === 'jewellery' || norm.includes('jewelry') || norm.includes('kundan')) {
    return <Gem className={className} />;
  }
  if (norm === 'invitations' || norm.includes('card') || norm.includes('printing')) {
    return <MailOpen className={className} />;
  }
  if (norm === 'gifts_favors' || norm.includes('gift') || norm.includes('bidh')) {
    return <Gift className={className} />;
  }
  if (norm === 'planners_staffing' || norm.includes('planner') || norm.includes('staff')) {
    return <Users className={className} />;
  }
  if (norm === 'entertainment' || norm.includes('dhol')) {
    return <Music className={className} />;
  }
  if (norm === 'seasonal_outdoor' || norm.includes('outdoor')) {
    return <Tent className={className} />;
  }
  if (norm === 'event_tech' || norm.includes('tech') || norm.includes('rsvp')) {
    return <QrCode className={className} />;
  }
  if (norm === 'custom_services') {
    return <Sparkles className={className} />;
  }
  if (norm === 'funeral_service') {
    return <Shield className={className} />;
  }

  return <Layers className={className} />;
}
