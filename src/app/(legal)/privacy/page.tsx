import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What Taskquay collects, why, who it is shared with, and how to have it deleted.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  const mail = <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>;
  return (
    <>
      <h1 className="tg-h2">Privacy Policy</h1>
      <p className="tg-legal-date">Last updated {LEGAL.updated}</p>
      <p>
        Taskquay is a workplace app for projects, tasks, chat, calls and meetings. It is run by {LEGAL.company} (“we”). This policy covers the website at taskquay.com and the Taskquay apps for Android and iPhone.
      </p>
      <p>We don’t sell your data, show ads, or use advertising trackers.</p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account details.</strong> Your name, email address and profile photo from Google when you sign in, plus your job title, department and role in the workspace. If you use a password, we store only a scrambled (hashed) version of it.</li>
        <li><strong>What you create.</strong> Projects, tasks, comments, notes, personal to-dos, chat messages, reactions, feed posts, and the photos, videos and files you upload.</li>
        <li><strong>Activity.</strong> What was changed in projects and tasks and by whom, task completion, streaks and points, and whether you are online.</li>
        <li><strong>Attendance.</strong> If your employer uses Fishtail HRMS, we look up your clock-in and clock-out times by your work email and show them to you. Managers may see attendance and work reports.</li>
        <li><strong>Calls and meetings.</strong> Who joined, when, and for how long. Guests who join a meeting give a display name and may give an email address.</li>
        <li><strong>Device details.</strong> The device name, platform and app version for each sign-in, a notification token if you allow notifications, and your browser type for web notifications. We use your IP address to limit repeated sign-in and join attempts.</li>
      </ul>

      <h2>Permissions in the apps</h2>
      <ul>
        <li><strong>Camera and microphone:</strong> for calls and for photos or videos you choose to take. On Android, the microphone keeps working during a call after you leave the app, and a notification shows while it does.</li>
        <li><strong>Photos and files:</strong> only the items you pick to share.</li>
        <li><strong>Notifications and full-screen alerts:</strong> for messages, task updates, buzzes and incoming calls.</li>
        <li><strong>Bluetooth:</strong> to play calls through your headset.</li>
      </ul>
      <p>We don’t collect your location or read your contacts. You can turn permissions off in your device settings.</p>

      <h2>Calls, recordings and transcripts</h2>
      <p>
        Audio and video in calls are encrypted while being sent. They go directly between the people in the call or through a relay server when a direct connection isn’t possible. Chat calls are not recorded.
      </p>
      <p>
        Meetings can be recorded or transcribed when that option is used. Recordings, transcripts, meeting chat and notes are stored with the meeting. Live captions use your browser’s speech recognition, so your browser’s maker may process the audio.
      </p>

      <h2>How we use it</h2>
      <p>
        To run Taskquay: sign you in, show your work to your team, deliver messages, calls and notifications, produce work reports for your organization, keep accounts secure, and fix problems. We rely on our agreement to provide the service, your organization’s and our legitimate interest in running a secure workplace tool, and your consent for optional device permissions.
      </p>

      <h2>Who can see it</h2>
      <ul>
        <li><strong>People in your workspace</strong>, according to their role. Your chats are visible to the people in them, and feed posts to the whole workspace. Administrators manage accounts and the stored data.</li>
        <li><strong>Services that help us run Taskquay</strong>, listed below. Each gets only what its job needs.</li>
        <li><strong>Authorities</strong>, if the law requires it.</li>
      </ul>
      <p>Depending on which features are in use, those services are:</p>
      <ul>
        <li>Google: sign-in, and Android notifications through Firebase</li>
        <li>Apple: iPhone notifications</li>
        <li>Expo: delivering notifications to the apps</li>
        <li>Resend or our email provider: sending email</li>
        <li>Groq, Google Gemini or OpenAI: writing meeting summaries and answering questions about a meeting, using its transcript, and drafting a monthly work report when someone asks for one, using task titles and descriptions</li>
        <li>LiveKit: carrying audio and video for some meetings</li>
        <li>GIPHY: GIF search, using the words you search for</li>
        <li>DiceBear: avatar pictures</li>
        <li>Our hosting provider, and Backblaze for encrypted backups</li>
      </ul>
      <p>When you share a link, our server opens that page to build a preview. These services may process data in other countries.</p>

      <h2>How long we keep it</h2>
      <p>
        We keep workspace content while your account or your organization’s workspace is active. Recordings stop being available after the retention period set for the meeting. After something is deleted, a copy can stay in backups until those backups are removed. We use backups only to recover from data loss.
      </p>

      <h2>Cookies and storage on your device</h2>
      <p>
        We use cookies that are needed to keep you signed in, and browser storage for settings such as your theme. The apps keep your sign-in in the device’s secure storage and a copy of recent data for speed, which is removed when you log out.
      </p>

      <h2>Security</h2>
      <p>
        Data is encrypted when sent to us, access is limited by role, and off-site backups are encrypted. No system is perfectly secure. If a breach affects you, we will tell you and the authorities where the law requires it.
      </p>

      <h2>Your choices and rights</h2>
      <p>
        You can edit your name and photo in Settings and delete content you are allowed to delete. Depending on where you live, you may also have the right to get a copy of your data, correct it, delete it, object to its use, or complain to a data protection authority. Write to {mail} and we will reply within 30 days. To close your account, see <Link href="/delete-account">Delete your account</Link>.
      </p>
      <p>If your employer gave you access, we may need to involve them in your request because work content belongs to the organization.</p>

      <h2>Children</h2>
      <p>Taskquay is for people at work and is not meant for anyone under 16. If you think a child has an account, tell us and we will remove it.</p>

      <h2>Changes</h2>
      <p>We will update this page when our practices change, and will tell you in the app or by email if a change is significant.</p>

      <h2>Contact</h2>
      <p>{LEGAL.company}, {mail}</p>
    </>
  );
}
