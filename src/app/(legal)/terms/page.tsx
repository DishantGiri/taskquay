import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using Taskquay on the web, Android and iPhone.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  const mail = <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>;
  return (
    <>
      <h1 className="tg-h2">Terms of Service</h1>
      <p className="tg-legal-date">Last updated {LEGAL.updated}</p>
      <p>
        These terms are an agreement between you and {LEGAL.company} (“we”) about using the Taskquay website and apps. By using Taskquay you accept them. If you don’t, please don’t use it.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You need to be at least 16 and allowed to use Taskquay by the organization whose workspace you join. An administrator approves new accounts.</li>
        <li>Use your own account, keep your sign-in safe, and tell us quickly if someone else has used it.</li>
        <li>Administrators of your workspace can change your role, limit your access or deactivate your account.</li>
      </ul>

      <h2>Your content</h2>
      <p>
        You, or your organization, keep ownership of what you put in Taskquay. You let us store, process and show it only so that we can run the service. Only upload things you have the right to share.
      </p>

      <h2>What isn’t allowed</h2>
      <p>Don’t use Taskquay to:</p>
      <ul>
        <li>harass, threaten, bully or discriminate against anyone, including through repeated calls or buzzes;</li>
        <li>share sexual, hateful, violent or illegal content, or anyone’s private information without permission;</li>
        <li>share or ask for anything that sexually exploits or endangers children. We remove it, close the account and report it to the authorities;</li>
        <li>record people without the consent the law requires;</li>
        <li>send spam or malware, or pretend to be someone else;</li>
        <li>break into, overload, copy or reverse engineer the service, except where the law allows it.</li>
      </ul>

      <h2>Reporting a problem</h2>
      <p>
        Report abusive content or behavior to your workspace administrator or to {mail}. Include what happened, where and when. We review reports, and may remove content or suspend accounts that break these rules.
      </p>

      <h2>Meeting summaries</h2>
      <p>AI-written meeting summaries and answers can be wrong. Check them before relying on them.</p>

      <h2>Emergency calls</h2>
      <p>Taskquay calls cannot reach emergency services. Use a phone for those.</p>

      <h2>Availability</h2>
      <p>
        We work to keep Taskquay running, but it can be interrupted, and features can change or end. Taskquay is provided “as is”, without warranties, as far as the law allows. Keep your own copies of anything you can’t afford to lose.
      </p>

      <h2>Liability</h2>
      <p>
        As far as the law allows, we are not responsible for indirect losses, or for lost profit, business or data, that come from using Taskquay. Nothing here limits rights or liability that the law does not allow us to limit.
      </p>

      <h2>Ending your use</h2>
      <p>
        You can stop at any time and <Link href="/delete-account">ask us to delete your account</Link>. We may suspend or close accounts that break these terms or put others at risk.
      </p>

      <h2>Privacy</h2>
      <p>Our <Link href="/privacy">Privacy Policy</Link> explains how we handle your data.</p>

      <h2>App stores</h2>
      <p>If you got the app from Google Play or the App Store, their terms apply as well. Google and Apple are not responsible for Taskquay or its support.</p>

      <h2>Law and changes</h2>
      <p>
        The law of the country where {LEGAL.company} is registered applies, along with any consumer rights you have where you live. We may update these terms and will tell you about significant changes. Using Taskquay after a change takes effect means you accept it.
      </p>

      <h2>Contact</h2>
      <p>{LEGAL.company}, {mail}</p>
    </>
  );
}
