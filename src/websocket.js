require('dotenv').config()

const fs = require('fs/promises')
const WebSocket = require('ws')
const maxmind = require('maxmind')
const wss = new WebSocket.Server({ port: process.env.PORT})

const clients = new Map()
let countId = 1

const allowedTypes = ['dados', 'chat']

const ipState = new Map()
let geoDB


wss.on('connection', async (ws, req) => {

    const ip = getClientIp(req)
    const state = ipState.get(ip)
    const location = await getLoc(ip).then(locFilter)

    if(clients.size >= 5) {
        ws.close()
        return
    }

    if(state?.banned) {
        ws.send(JSON.stringify({type: "alert", message: "conexão não autorizada."}))
        ws.close()
        return
    }

    ws.ip = ip
    ws.id = countId++
    ws.loc = location
    Ban(ws.ip)
    
    let log = {
        event:'connect',
        ip: ws.ip,
        id: ws.id,
        loc: ws.loc,
        time: new Date().toLocaleString('pt-BR', {
            timeZone: 'America/Sao_Paulo'
        })
    }
    
    if(location) {
        try {
            if(location?.['país'] !== 'Brasil') {
                throw new Error('País de origem não permitido ou desconhecido.')
            }
            if(!location?.cidade) {
                throw new Error('Cidade desconhecida.')
            }
        } catch (err) {
            ws.close()
            log = {
             event:'reject',
             ip: ws.ip,
             id: ws.id,
             loc: ws.loc,
             motivo: err,
             time: new Date().toLocaleString('pt-BR', {
             timeZone: 'America/Sao_Paulo'
        })
    }
            Log('data/log.json', log)
            console.log(`Conexão oriunda de ${location?.['país'].toUpperCase() ?? 'país desconhecido'} foi rejeitada.`, err)
            return
        }
    }

    clients.set(ws.id, ws)
    
    Log('data/log.json', log)
    
    ws.send(`Conexão aceita! | ID: ${ws.id}`)
    console.log(`Novo cliente conectado. ID: ${ws.id} || IP: ${ws.ip}`)

    ws.on('close', () => {
        clients.delete(ws.id)
        console.log(`Cliente ${ws.id} desconectou | IP: ${ws.ip}`)
    })
    
    ws.on('message', (data) => {
        let payload
        try {
            payload = JSON.parse(data.toString())
        } catch {
            ws.send(JSON.stringify({type: 'error', message: 'sua mensagem não está no formato JSON'}))
            return
        }

        if (!allowedTypes.includes(payload.type)) {
            ws.close()
            return
        }
        
        if(payload.type === 'dados') {

            if(!payload.message?.[0]?.caminho || !payload.message?.[0]?.info) {
                ws.close()
                return
            }

            const logData = {
                ID: ws.id,
                IP: ws.ip,
                time: new Date().toLocaleString('pt-BR', {
                    timeZone: 'America/Sao_Paulo'
                }),
                data: payload.message,
            }

            console.log('MENSAGEM RECEBIDA:', {ID: ws.id, IP:ws.ip, type: payload.type, message: payload.message},)

            Log('data/dados.json', logData)

            ws.close()
            return
        }
        else {
            ws.send(JSON.stringify({type: 'ack', message: 'mensagem recebida com sucesso'}))
        }
        console.log(payload)
    })
    
})

function getClientIp(req) {
    const rawIp = (req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress)
    return rawIp.startsWith('::ffff:') ? rawIp.replace('::ffff:', '') : rawIp
}

async function Log(banco, data) {
    let dados = []
    try {
        const file =  await fs.readFile(banco)
        dados = JSON.parse(file)
        
    } catch (err) {
        dados = []
    }

    dados.push(data)
    await fs.writeFile(banco, JSON.stringify(dados, null, 2))
}

function Ban(ip) {
    ipState.set(ip, {
        banned: true,
    })
}

async function getLoc(ip) {
    try {
        if(!geoDB) {
            geoDB = await maxmind.open("database/GeoLite2-City.mmdb")
        }
        return geoDB.get(ip)
    } catch (err) {
        console.log('operação falhou:', err)
        console.log("CWD:", process.cwd());
        return

    }
}

async function locFilter(data) {

    const radius = data?.location?.accuracy_radius
    const dados = {
        'continente': data?.continent?.names?.['pt-BR'] || 'desconhecido',
        'país': data?.country?.names?.['pt-BR'] || 'desconhecido',
        'estado': data?.subdivisions?.[0]?.iso_code || 'desconhecido',
        'cidade': data?.city?.names?.['pt-BR'] || 'desconhecido',
        'localização': {
            latitude: data?.location?.latitude || 'desconhecido',
            longitude: data?.location?.longitude || 'desconhecido',
            'precisão': accuracyRadius(data?.location?.accuracy_radius),
            raio: radius != null ? `${radius} KM    ` : 'desconhecido',
            time_zone: data?.location?.time_zone || 'desconhecido'
        },

    }

    return dados
}

function accuracyRadius(radius) {
    if (radius == null || radius == undefined) return 'desconhecido'
    if (radius < 50) return 'excelente'
    if (radius < 200) return 'bom'
    if (radius < 300) return 'ok'
    if (radius < 500) return 'ruim'
    return 'horrivel'
}

console.log(`Servidor rodando na porta: ${process.env.PORT}`)