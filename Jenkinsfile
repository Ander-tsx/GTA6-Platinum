// Despliegue de GTA VI Platinum en la EC2. Dos jobs de Jenkins usan este mismo archivo:
//   platinum-test -> rama test        platinum-prod -> rama prod
// Las variables de cada ambiente vienen de una credencial "Secret file": platinum-env-<rama>.
pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timeout(time: 30, unit: 'MINUTES')
    }

    stages {
        stage('Preparar') {
            steps {
                script {
                    def branch = (env.BRANCH_NAME ?: env.GIT_BRANCH ?: '').replaceFirst(/^origin\//, '')
                    if (!(branch in ['test', 'prod'])) {
                        error "La rama '${branch}' no se despliega: solo test y prod"
                    }
                    env.APP_ENV = branch
                    env.COMPOSE_PROJECT_NAME = "platinum-${branch}"
                    env.ENV_CREDENTIAL = "platinum-env-${branch}"
                }
                echo "Desplegando ${env.APP_ENV} desde ${env.GIT_COMMIT ?: 'el último commit'}"
            }
        }

        stage('Construir imágenes') {
            steps {
                compose('build --pull')
            }
        }

        stage('Levantar servicios') {
            steps {
                compose('up -d --remove-orphans')
            }
        }

        stage('Verificar') {
            steps {
                echo 'Esperando a que la API responda...'
                sh '''
                    docker run --rm --network proxy-net curlimages/curl:latest \
                        -fsS --retry 60 --retry-delay 3 --retry-all-errors --retry-max-time 240 \
                        "http://platinum-api-${APP_ENV}:8080/actuator/health"
                '''
            }
        }

        stage('Limpiar') {
            steps {
                sh 'docker image prune -f'
            }
        }
    }

    post {
        success {
            echo "GTA VI Platinum ${env.APP_ENV} quedó desplegado"
        }
        failure {
            echo 'Falló el despliegue. Registros de la API:'
            sh 'docker logs --tail 80 "platinum-api-${APP_ENV}" || true'
        }
    }
}

/** docker compose con las variables del ambiente; Jenkins borra la copia del archivo al terminar. */
def compose(String args) {
    withCredentials([file(credentialsId: env.ENV_CREDENTIAL, variable: 'ENV_FILE')]) {
        sh "docker compose --env-file \"\$ENV_FILE\" ${args}"
    }
}
