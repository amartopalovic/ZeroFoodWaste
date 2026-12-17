import nodemailer from 'nodemailer'
import { config } from '../config/config.ts'

type Email = { to: string; subject: string; text: string }

// Sends through the mail settings. Without them it uses a throwaway test inbox, where nothing
// reaches a real person, and prints a link to view the email.
export async function sendEmail(email: Email) {
  // The tests never reach the network, whatever the settings say.
  if (config.nodeEnv === 'test') return

  const { transport, from } = config.mail
    ? connectTo(config.mail)
    : await getTestInbox()
  const info = await transport.sendMail({
    from: { name: 'Zero Food Waste', address: from },
    ...email,
  })
  if (!config.mail) {
    console.log(
      `Email to the test inbox: ${nodemailer.getTestMessageUrl(info)}`,
    )
  }
}

type MailServer = NonNullable<typeof config.mail>

const connectTo = ({ host, port, user, password, from }: MailServer) => ({
  transport: nodemailer.createTransport({
    host,
    port,
    auth: { user, pass: password },
  }),
  from,
})

let testInbox: ReturnType<typeof createTestInbox> | undefined

// Created for the first email, and kept until the server stops.
async function getTestInbox() {
  if (config.nodeEnv === 'production') {
    throw new Error('The mail settings are not set.')
  }
  testInbox ??= createTestInbox()
  try {
    return await testInbox
  } catch (error) {
    // The next email tries again.
    testInbox = undefined
    throw error
  }
}

async function createTestInbox() {
  const { smtp, user, pass } = await nodemailer.createTestAccount()
  return connectTo({
    host: smtp.host,
    port: smtp.port,
    user,
    password: pass,
    from: user,
  })
}
