import { DarkModeToggle } from 'jamstacks';
import { site } from '../lib/site';
import { RequestLink } from './detailing';
import { SiteLink } from './site-link';

const navigation = [
  ['/packages/', 'Packages'], ['/results/', 'Results'],
  ['/service-areas/', 'Service areas'], ['/contact/', 'Contact'],
] as const;

export function Wordmark() {
  const separator = site.name.lastIndexOf(' ');
  const name = separator < 0 ? site.name : site.name.slice(0, separator);
  return <SiteLink href="/" className="wordmark">
    <strong>{name}</strong>{separator >= 0 && <small>{site.name.slice(separator)}</small>}
  </SiteLink>;
}

export function SiteHeader() {
  return <header className="gloss tape-edge light-bar">
    <div className="wrap site-header">
      <Wordmark />
      <nav aria-label="Main" className="main-nav">
        {navigation.map(([href, label]) => <SiteLink key={href} href={href} markCurrent="page">{label}</SiteLink>)}
      </nav>
      <div className="header-actions flex items-center gap-4">
        <div className="hidden lg:block"><RequestLink>Request a detail</RequestLink></div>
        <DarkModeToggle />
      </div>
    </div>
  </header>;
}
