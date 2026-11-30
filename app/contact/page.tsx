
"use client";

import { useState } from "react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("General Enquiry");
  const [message, setMessage] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const text = `Hello Team Keh & Devine.

Name: ${name}
Email: ${email}
Subject: ${subject}

Message:
${message}`;

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;

    window.open(whatsappUrl, "_blank");
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">

      <section className="bg-[#102B5C] px-6 py-20 text-center text-white">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-200">
          Contact & Support
        </p>

        <h1 className="mx-auto max-w-3xl text-4xl font-bold md:text-5xl">
          We're Here to Help.
        </h1>

        <p className="mx-auto mt-5 max-w-2xl leading-7 text-blue-100">
          Have a question, need assistance or want to work with us?
          Send a message to Team Keh & Devine.
        </p>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-800">
            Get in Touch
          </p>

          <h2 className="mt-3 text-3xl font-bold text-[#102B5C]">
            Let's Start a Conversation.
          </h2>

          <p className="mt-5 leading-7 text-slate-600">
            Whether you are a student looking for information, a business
            interested in advertising, or an event organiser seeking
            promotion, our team is ready to hear from you.
          </p>

          <div className="mt-10 space-y-6">
            <div>
              <h3 className="font-bold text-[#102B5C]">General Enquiries</h3>
              <p className="mt-1 text-sm text-slate-600">
                Questions about our platform and services.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-[#102B5C]">Business Advertising</h3>
              <p className="mt-1 text-sm text-slate-600">
                For businesses interested in reaching students.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-[#102B5C]">
                Accommodation & Events
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                For property and event information submissions.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <h2 className="text-2xl font-bold text-[#102B5C]">
            Send Us a Message
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Complete the form and continue to WhatsApp to send your enquiry.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Full Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
                placeholder="Enter your name"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
                placeholder="Enter your email"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Enquiry Category
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
              >
                <option>General Enquiry</option>
                <option>Student Support</option>
                <option>Business Advertising</option>
                <option>Accommodation Listing</option>
                <option>Event Promotion</option>
                <option>Partnership</option>
                <option>Other</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Your Message
              </label>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
                placeholder="How can we help you?"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#102B5C] px-6 py-3 font-semibold text-white hover:bg-blue-900"
            >
              Continue to WhatsApp
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
