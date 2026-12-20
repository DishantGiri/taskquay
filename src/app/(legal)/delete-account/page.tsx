import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Delete your account",
  description: "How to delete your Taskquay account and data.",
  alternates: { canonical: "/delete-account" },
};

const MAILTO = `mailto:${LEGAL.contactEmail}?subject=${encodeURIComponent("Delete my Taskquay account")}&body=${encodeURIComponent("Please delete my Taskquay account and the data linked to it.\n\nName:\nAccount email:\n")}`;

export default function DeleteAccountPage() {
  return (
    <>
      <h1 className="tg-h2">Delete your Taskquay account</h1>
      <p>You can ask {LEGAL.company} to delete your Taskquay account and personal data at any time. You don’t need the app installed.</p>

      <h2>How to ask</h2>
      <ol>
        <li>Email <a href={MAILTO}>{LEGAL.contactEmail}</a> from the address you use to sign in, with the subject “Delete my Taskquay account”.</li>
        <li>We may reply to confirm that the request is really yours.</li>
        <li>We delete the account within 30 days and email you when it’s done.</li>
      </ol>

      <h2>What is deleted</h2>
      <ul>
        <li>Your profile: name, email, photo, job title and sign-in details</li>
        <li>Your personal to-dos, notes and sticky notes</li>
        <li>Your chat messages, feed posts, comments, reactions and the files you uploaded</li>
        <li>Your notifications, device sign-ins and notification tokens</li>
      </ul>

      <h2>What may be kept</h2>
      <ul>
        <li><strong>Team work.</strong> Projects, tasks and milestones you created belong to your organization, so they stay, without your personal details.</li>
        <li><strong>Backups.</strong> Copies can remain in backups until those backups are removed. We don’t use them for anything except recovering from data loss.</li>
        <li><strong>Legal records.</strong> Anything the law requires us to keep, only for as long as it requires.</li>
      </ul>
      <p>Attendance records in Fishtail HRMS belong to your employer and aren’t deleted with your Taskquay account. Ask your employer about those.</p>

      <h2>Delete only some of your data</h2>
      <p>You can delete your own messages, posts, notes and to-dos in Taskquay without closing your account. For anything you can’t delete yourself, send us an email saying what you’d like removed.</p>

      <p>Read more in our <Link href="/privacy">Privacy Policy</Link>.</p>
    </>
  );
}
