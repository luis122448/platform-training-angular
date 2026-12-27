import { Component, OnInit, signal } from '@angular/core';
import { IconDefinition, faFacebookF, faInstagram, faLinkedinIn, faTiktok, faWhatsapp, faYoutube } from '@fortawesome/free-brands-svg-icons';
import { faBuilding, faCalendarCheck, faCubes, faEnvelope, faGlobe, faHeadset, faLocationDot, faPhone, faSignal } from '@fortawesome/free-solid-svg-icons';
import { CompanyProfileModel } from '@platform-model/company-profile.model';
import { CompanyService } from '@platform-service/company.service';

interface ContactRow { icon: IconDefinition; label: string; href?: string; }
interface SocialLink { icon: IconDefinition; label: string; href: string; }

// Home: who is behind the academy (data from tbl_company_profile)
@Component({
  selector: 'app-company-card',
  templateUrl: './company-card.component.html',
})
export class CompanyCardComponent implements OnInit {

  profile = signal<CompanyProfileModel | null>(null);
  contacts: ContactRow[] = [];
  socials: SocialLink[] = [];
  showMore = false;
  faBuilding = faBuilding;
  faCalendarCheck = faCalendarCheck;
  faCubes = faCubes;

  constructor(private companyService: CompanyService) { }

  ngOnInit(): void {
    this.companyService.getProfile().subscribe(p => {
      this.profile.set(p);
      if (p) {
        this.contacts = this.buildContacts(p);
        this.socials = this.buildSocials(p);
      }
    });
  }

  private buildContacts(p: CompanyProfileModel): ContactRow[] {
    const rows: ContactRow[] = [];
    if (p.address) {
      rows.push({ icon: faLocationDot, label: p.city ? `${p.address}, ${p.city}` : p.address });
    }
    if (p.phones) {
      rows.push({ icon: faPhone, label: p.phones, href: `tel:+51${p.phones.split('/')[0].replace(/\D/g, '')}` });
    }
    if (p.whatsapp) {
      rows.push({ icon: faWhatsapp, label: 'WhatsApp', href: `https://wa.me/${p.whatsapp.replace(/\D/g, '')}` });
    }
    if (p.email) {
      rows.push({ icon: faEnvelope, label: p.email, href: `mailto:${p.email}` });
    }
    if (p.website) {
      rows.push({ icon: faGlobe, label: p.website.replace(/^https?:\/\//, ''), href: p.website });
    }
    if (p.supportUrl) {
      rows.push({ icon: faHeadset, label: 'Soporte técnico', href: p.supportUrl });
    }
    if (p.statusPageUrl) {
      rows.push({ icon: faSignal, label: 'Estado de los servicios', href: p.statusPageUrl });
    }
    return rows;
  }

  private buildSocials(p: CompanyProfileModel): SocialLink[] {
    const all: (SocialLink | null)[] = [
      p.facebookUrl ? { icon: faFacebookF, label: 'Facebook', href: p.facebookUrl } : null,
      p.youtubeUrl ? { icon: faYoutube, label: 'YouTube', href: p.youtubeUrl } : null,
      p.linkedinUrl ? { icon: faLinkedinIn, label: 'LinkedIn', href: p.linkedinUrl } : null,
      p.instagramUrl ? { icon: faInstagram, label: 'Instagram', href: p.instagramUrl } : null,
      p.tiktokUrl ? { icon: faTiktok, label: 'TikTok', href: p.tiktokUrl } : null,
    ];
    return all.filter((s): s is SocialLink => !!s);
  }
}
