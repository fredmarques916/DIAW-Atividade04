import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const isWindows = process.platform === 'win32'
const backendDir = path.join(__dirname, 'pokedex', 'backend')
const frontendDir = path.join(__dirname, 'pokedex', 'frontend')

const COLORS = {
  reset: '\x1b[0m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  yellow: '\x1b[33m',
  green: '\x1b[32m',
  red: '\x1b[31m'
}

function logSystem(message, color = COLORS.green) {
  console.log(`${color}[POKÉDEX]${COLORS.reset} ${message}`)
}

function prefixStream(stream, label, color, target) {
  let buffer = ''
  stream.on('data', (chunk) => {
    buffer += chunk.toString()
    const lines = buffer.split(/\r?\n/)
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (line.trim().length > 0) {
        target.write(`${color}[${label}]${COLORS.reset} ${line}\n`)
      }
    }
  })
  stream.on('end', () => {
    if (buffer.trim().length > 0) {
      target.write(`${color}[${label}]${COLORS.reset} ${buffer}\n`)
    }
  })
}

// Verifica configuração de ambiente do MongoDB sem expor credenciais
const envFilePath = path.join(backendDir, '.env')
if (!existsSync(envFilePath) && !process.env.MONGODB_URI) {
  logSystem(
    'Aviso: pokedex/backend/.env não encontrado e MONGODB_URI não definida. O backend tentará conectar em mongodb://localhost:27017/pokedex.',
    COLORS.yellow
  )
}

// Instala dependências do frontend automaticamente se node_modules ainda não existir
const nodeModulesPath = path.join(frontendDir, 'node_modules')
if (!existsSync(nodeModulesPath)) {
  logSystem('Dependências do frontend não encontradas. Executando npm install...', COLORS.yellow)
  const install = isWindows
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm install'], {
        cwd: frontendDir,
        stdio: 'inherit'
      })
    : spawnSync('npm', ['install'], {
        cwd: frontendDir,
        stdio: 'inherit'
      })
  if (install.status !== 0) {
    logSystem('Falha ao instalar dependências do frontend.', COLORS.red)
    process.exit(install.status ?? 1)
  }
}

const children = []
let shuttingDown = false

function killTree(child) {
  if (!child || !child.pid || child.killed) return
  if (isWindows) {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  } else {
    try {
      process.kill(-child.pid, 'SIGTERM')
    } catch {
      try {
        child.kill('SIGTERM')
      } catch {
        // Processo já encerrado
      }
    }
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return
  shuttingDown = true
  logSystem('Encerrando Backend e Frontend...', COLORS.yellow)
  for (const child of children) {
    killTree(child)
  }
  process.exit(exitCode)
}

function startProcess(label, color, command, args, cwd) {
  const child = isWindows
    ? spawn('cmd.exe', ['/d', '/s', '/c', [command, ...args].join(' ')], {
        cwd,
        stdio: ['ignore', 'pipe', 'pipe']
      })
    : spawn(command, args, {
        cwd,
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: true
      })

  prefixStream(child.stdout, label, color, process.stdout)
  prefixStream(child.stderr, label, color, process.stderr)

  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      logSystem(
        `${label} encerrado (código: ${code ?? 'n/a'}, sinal: ${signal ?? 'nenhum'}). Encerrando aplicação...`,
        COLORS.red
      )
      shutdown(code ?? 1)
    }
  })

  children.push(child)
  return child
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

logSystem('Iniciando Backend (Spring Boot :8080) e Frontend (Vite :5173)...')
logSystem('Pressione Ctrl+C para encerrar ambos os serviços.')

const mavenCmd = isWindows ? 'mvnw.cmd' : './mvnw'
const npmCmd = isWindows ? 'npm.cmd' : 'npm'

startProcess('BACKEND ', COLORS.cyan, mavenCmd, ['spring-boot:run'], backendDir)
startProcess('FRONTEND', COLORS.magenta, npmCmd, ['run', 'dev'], frontendDir)
