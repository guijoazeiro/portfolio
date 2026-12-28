import {stackTechnologies} from '../../../constants/constants.ts'
import pt from '../../../messages/pt.json' with {type:'json'}
import {experiences,projects} from './portfolioContent.js'

// Illustrative files only. Nothing here is executed or taken from client code.
const examples={
  'Node.js':['backend','node.js','#92d45f',`// Node.js · API de perfil
import { createServer } from 'node:http'

const perfil = {
  nome: '${pt.Hero.name}',
  cargo: '${pt.Hero.role}'
}

createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(perfil))
}).listen(3000)`],
  Express:['backend','express.js','#e1e8f4',`// Express · Rotas e respostas HTTP
import express from 'express'

const app = express()

app.get('/stack', (req, res) => {
  res.json(['Node.js', 'TypeScript', 'Go', 'Python'])
})

app.listen(3000)`],
  NestJS:['backend','nestjs.ts','#fa657a',`// NestJS · Controller de perfil
import { Controller, Get } from '@nestjs/common'

@Controller('perfil')
export class PerfilController {
  @Get()
  consultar() {
    return { nome: '${pt.Hero.name}' }
  }
}`],
  Fastify:['backend','fastify.ts','#edf2fe',`// Fastify · Monitoramento de uma API
import Fastify from 'fastify'

const app = Fastify({ logger: true })

app.get('/health', async () => ({
  status: 'ok',
  uptime: process.uptime()
}))

await app.listen({ port: 3000 })`],
  'Spring Boot':['backend','spring-boot.java','#94d761',`// Spring Boot · Endpoint de projetos
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
class Projetos {
  @GetMapping("/projetos")
  List<String> listar() {
    return List.of("${projects[1].title}", "${projects[2].title}");
  }
}`],
  TypeScript:['linguagens','typescript.ts','#70b5ff',`// TypeScript · Contrato de dados
type Projeto = {
  titulo: string
  tecnologias: string[]
}

const filtrar = (itens: Projeto[], tech: string) =>
  itens.filter(projeto =>
    projeto.tecnologias.includes(tech)
  )`],
  Python:['linguagens','python.py','#ffdc77',`# Python · Controle de estoque
from collections import Counter

estoque = Counter(cabos=12, teclados=4)
saidas = Counter(cabos=3, teclados=1)

estoque.subtract(saidas)

for item, saldo in estoque.items():
    print(item, saldo)`],
  Go:['linguagens','main.go','#56d5ef',`// Go · Conversão de arquivos
package main

import (
  "fmt"
  "path/filepath"
)

func main() {
  formato := filepath.Ext("video.mp4")
  fmt.Println(formato)
}`],
  Java:['linguagens','Evento.java','#ffaf68',`// Java · Evento entre microsserviços
import java.time.Instant;
import java.util.UUID;

public record Evento(
  UUID id,
  String tipo,
  Instant criadoEm
) {}`],
  React:['frontend','react.tsx','#61dafb',`// React · Componentes de interface
type Props = { tecnologias: string[] }

export function Stack({ tecnologias }: Props) {
  return (
    <ul>
      {tecnologias.map(nome => (
        <li key={nome}>{nome}</li>
      ))}
    </ul>
  )
}`],
  'Next.js':['frontend','next.tsx','#f4f4f5',`// Next.js · Página de projeto
export const metadata = {
  title: '${projects[1].title}'
}

export default function Page() {
  return (
    <main>
      <h1>{metadata.title}</h1>
    </main>
  )
}`],
  'Tailwind CSS':['frontend','tailwind.css','#51d6ff',`/* Tailwind CSS · Layout responsivo */
@import "tailwindcss";

@layer components {
  .projetos {
    @apply grid gap-4 md:grid-cols-2;
  }
}`],
  PostgreSQL:['bancos','postgres.sql','#77b6fc',`-- PostgreSQL · Consulta por tecnologia
SELECT p.titulo,
       array_agg(t.nome ORDER BY t.nome) AS stack
FROM projetos p
JOIN tecnologias t ON t.projeto_id = p.id
GROUP BY p.id, p.titulo
ORDER BY p.titulo;`],
  Redis:['bancos','redis.cli','#ff7379',`# Redis · Cache com expiração
SET projeto:42:status "convertendo" EX 300
GET projeto:42:status

# Tempo restante em segundos
TTL projeto:42:status`],
  MongoDB:['bancos','mongodb.js','#60d278',`// MongoDB · Busca em documentos
db.projetos.find(
  { tecnologias: 'MongoDB' },
  {
    _id: 0,
    titulo: 1,
    tecnologias: 1
  }
).sort({ titulo: 1 })`],
  'SQL Server':['bancos','sql-server.sql','#ff838b',`-- SQL Server · Últimos projetos
SELECT TOP (5)
    titulo,
    criado_em
FROM dbo.projetos
ORDER BY criado_em DESC;`],
  AWS:['infra','aws.sh','#ffb457',`# AWS · Arquivos de uma aplicação no S3
aws s3api list-objects-v2 \\
  --bucket exemplo-portfolio \\
  --prefix public/ \\
  --query 'Contents[].Key' \\
  --output table`],
  Docker:['infra','Dockerfile','#65bcff',`# Docker · Imagem para uma API
FROM node:22-alpine
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src

USER node
EXPOSE 3000
CMD ["node", "src/node.js"]`],
  'GitHub Actions':['infra','actions.yml','#78b3ff',`# GitHub Actions · Testes a cada pull request
name: Testes
on: pull_request

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm test`],
  Linux:['infra','linux.sh','#e4e4e7',`# Linux · Estado do servidor
uptime
df -h

# Últimas mensagens do NGINX
journalctl -u nginx -n 20 --no-pager`],
  NGINX:['infra','nginx.conf','#60d2a0',`# NGINX · Proxy reverso
server {
  listen 80;

  location /api/ {
    proxy_pass http://localhost:3000/;
    proxy_set_header Host $host;
  }
}`],
  OpenAI:['automação','openai.py','#87e0ca',`# OpenAI · Preparação de mensagens
def montar_mensagem(texto):
    return {
        "role": "user",
        "content": texto.strip(),
    }

mensagem = montar_mensagem("Resuma o relatório")`],
  n8n:['automação','n8n.json','#fc7994',`{
  "name": "Aviso de novo projeto",
  "nodes": [
    {
      "name": "Receber evento",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 2,
      "position": [0, 0],
      "parameters": { "path": "projetos" }
    }
  ],
  "connections": {}
}`]
}

// Match only mentions in the public portfolio. Word boundaries distinguish
// Go from "código", Java from JavaScript, and SQL Server from generic SQL.
const aliases={Go:['Golang'],PostgreSQL:['Postgres'],Linux:['Ubuntu']}
function references(name){
  const terms=[name,...(aliases[name]??[])].map(term=>term.replaceAll('.','\\.'))
  const match=new RegExp('(?:^|[^\\p{L}\\p{N}])(?:'+terms.join('|')+')(?![\\p{L}\\p{N}])','iu')
  return {
    jobs:experiences.filter(job=>job.bullets.some(line=>match.test(line))),
    repos:projects.filter(project=>[project.description,...project.technologies].some(line=>match.test(line)))
  }
}

export const folders=[
  ['backend','#8ac6ff'],['linguagens','#c6adff'],['frontend','#6edbc9'],
  ['bancos','#f0c67a'],['infra','#f4a07f'],['automação','#eb98bf']
].map(([name,color])=>({name,color,files:[]}))

for(const name of stackTechnologies){
  const [folder,file,color,code]=examples[name]
  folders.find(group=>group.name===folder).files.push({name,folder,file,color,code,...references(name)})
}
export const files=folders.flatMap(group=>group.files)
export const initialFile=files[0]

export function matchFiles(query){
  const normalize=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const key=normalize(query.trim())
  return files.filter(item=>normalize([item.name,item.file,item.folder].join(' ')).includes(key))
}
