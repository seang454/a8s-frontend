pipeline {
    agent { label 'master' }

    triggers {
        githubPush()
    }

    environment {
        DOCKER_IMAGE_NAME = "a8s-frontend"
        REPLICAS = "1"
        DOMAIN = "autonomous-istad.com"
        HELM_REPO = "https://github.com/chengdevith/a8s-frontend-chart.git"
        PROXY_BODY_SIZE = "200m"
        PROXY_BUFFERING = "off"
        PROXY_BUFFERS_NUMBER = "8"
        PROXY_BUFFER_SIZE = "16k"
        PROXY_READ_TIMEOUT = "300"
        PROXY_CONNECT_TIMEOUT = "300"
    }

    stages {
        stage('Set Commit SHA') {
            steps {
                script {
                    env.TAG = sh(
                        script: "git rev-parse --short=8 HEAD",
                        returnStdout: true
                    ).trim()
                }

                sh 'echo "TAG = $TAG"'
            }
        }

        stage('Build & Push Docker Image') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'DOCKERHUB-CREDENTIAL',
                        usernameVariable: 'DOCKER_USER',
                        passwordVariable: 'DOCKER_PASS'
                    )
                ]) {
                    sh '''
                    echo "$DOCKER_PASS" | docker login -u "$DOCKER_USER" --password-stdin

                    docker buildx inspect jenkins-builder >/dev/null 2>&1 || \
                    docker buildx create --use --name jenkins-builder

                    docker buildx use jenkins-builder

                    docker buildx build \
                    --push \
                    --tag $DOCKER_USER/$DOCKER_IMAGE_NAME:$TAG \
                    --cache-from type=registry,ref=$DOCKER_USER/$DOCKER_IMAGE_NAME:cache \
                    --cache-to type=registry,ref=$DOCKER_USER/$DOCKER_IMAGE_NAME:cache,mode=max \
                    .
                    '''
                }
            }
        }

        stage('Checkout Helm Repo') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'a8s-frontend-chart-credential',
                        usernameVariable: 'GIT_USER',
                        passwordVariable: 'GIT_TOKEN'
                    )
                ]) {
                    sh '''
                    rm -rf helm_repo
                    git clone https://$GIT_USER:$GIT_TOKEN@github.com/chengdevith/a8s-frontend-chart.git helm_repo
                    '''
                }
            }
        }

        stage('Update Helm Chart') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'DOCKERHUB-CREDENTIAL',
                        usernameVariable: 'DOCKER_USER',
                        passwordVariable: 'DOCKER_PASS'
                    )
                ]) {
                    sh '''
                    set -e
                    cd helm_repo

                    echo "TAG from Jenkins: $TAG"

                    export IMAGE_REPO="$DOCKER_USER/$DOCKER_IMAGE_NAME"

                    echo "Before:"
                    yq '.image.repository, .image.tag' values.yaml

                    yq -i '.image.repository = strenv(IMAGE_REPO)' values.yaml
                    yq -i '.image.tag = strenv(TAG)' values.yaml
                    yq -i '.ingress.hosts[0].paths[0].pathType = "Prefix"' values.yaml

                    echo "After:"
                    yq '.image.repository, .image.tag' values.yaml

                    export PROXY_BUFFERING="on"
                    export PROXY_BUFFERS_NUMBER="16"
                    export PROXY_BUFFER_SIZE="16k"
                    export PROXY_BODY_SIZE="50m"
                    export PROXY_READ_TIMEOUT="300"
                    export PROXY_CONNECT_TIMEOUT="300"

                    yq -i ".replicaCount=$REPLICAS" values.yaml
                    yq -i ".service.port=3000" values.yaml

                    yq -i '.livenessProbe.httpGet.path = "/"' values.yaml
                    yq -i ".livenessProbe.httpGet.port=3000" values.yaml
                    yq -i ".livenessProbe.initialDelaySeconds=30" values.yaml
                    yq -i ".livenessProbe.periodSeconds=10" values.yaml
                    yq -i ".livenessProbe.timeoutSeconds=5" values.yaml
                    yq -i ".livenessProbe.failureThreshold=5" values.yaml

                    yq -i '.readinessProbe.httpGet.path = "/"' values.yaml
                    yq -i ".readinessProbe.httpGet.port=3000" values.yaml
                    yq -i ".readinessProbe.initialDelaySeconds=15" values.yaml
                    yq -i ".readinessProbe.periodSeconds=10" values.yaml
                    yq -i ".readinessProbe.timeoutSeconds=5" values.yaml
                    yq -i ".readinessProbe.failureThreshold=5" values.yaml

                    yq -i '.envSecretName = ""' values.yaml

                    yq -i '.podAnnotations."vault.hashicorp.com/agent-inject" = "true"' values.yaml
                    yq -i '.podAnnotations."vault.hashicorp.com/agent-pre-populate-only" = "true"' values.yaml
                    yq -i '.podAnnotations."vault.hashicorp.com/role" = "a8s-frontend"' values.yaml
                    yq -i '.podAnnotations."vault.hashicorp.com/agent-inject-secret-app.env" = "secret/data/a8s/frontend"' values.yaml
                    yq -i '.podAnnotations."vault.hashicorp.com/agent-inject-perms-app.env" = "0644"' values.yaml

                    yq -i 'del(.podAnnotations."vault.hashicorp.com/tls-secret")' values.yaml
                    yq -i 'del(.podAnnotations."vault.hashicorp.com/ca-cert")' values.yaml

                    cat >/tmp/vault-template.txt <<'EOF'
                    {{- with secret "secret/data/a8s/frontend" -}}
                    {{- range $k, $v := .Data.data }}
                    {{ $k }}="{{ $v }}"
                    {{- end }}
                    {{- end }}
                    EOF

                    yq -i '.podAnnotations."vault.hashicorp.com/agent-inject-template-app.env" = load_str("/tmp/vault-template.txt")' values.yaml

                    yq -i '.serviceAccount.create = true' values.yaml
                    yq -i '.serviceAccount.automount = true' values.yaml
                    yq -i '.serviceAccount.name = "a8s-frontend"' values.yaml

                    yq -i '.ingress.enabled = true' values.yaml
                    yq -i '.ingress.annotations."cert-manager.io/cluster-issuer" = "letsencrypt-prod"' values.yaml
                    yq -i '.ingress.className = "nginx"' values.yaml
                    yq -i '.ingress.hosts[0].host = strenv(DOMAIN)' values.yaml
                    yq -i '.ingress.tls = [{"secretName": strenv(DOCKER_IMAGE_NAME) + "-tls", "hosts": [strenv(DOMAIN)]}]' values.yaml

                    yq -i '.ingress.annotations."nginx.ingress.kubernetes.io/proxy-buffering" = strenv(PROXY_BUFFERING)' values.yaml
                    yq -i '.ingress.annotations."nginx.ingress.kubernetes.io/proxy-buffers-number" = strenv(PROXY_BUFFERS_NUMBER)' values.yaml
                    yq -i '.ingress.annotations."nginx.ingress.kubernetes.io/proxy-buffer-size" = strenv(PROXY_BUFFER_SIZE)' values.yaml
                    yq -i '.ingress.annotations."nginx.ingress.kubernetes.io/proxy-body-size" = strenv(PROXY_BODY_SIZE)' values.yaml
                    yq -i '.ingress.annotations."nginx.ingress.kubernetes.io/proxy-read-timeout" = strenv(PROXY_READ_TIMEOUT)' values.yaml
                    yq -i '.ingress.annotations."nginx.ingress.kubernetes.io/proxy-connect-timeout" = strenv(PROXY_CONNECT_TIMEOUT)' values.yaml

                    echo "Final image:"
                    yq '.image.repository, .image.tag' values.yaml

                    git diff values.yaml
                    '''
                }
            }
        }

        stage('Commit & Push Helm Changes') {
            steps {
                sh '''
                cd helm_repo

                git config user.email "chengdevith5@gmail.com"
                git config user.name "chengdevith"

                git add values.yaml

                if git diff --cached --quiet; then
                    echo "No Helm changes to commit"
                else
                    git commit -m "update frontend image to $TAG"
                    git push origin main
                fi
                '''
            }
        }
    }

    post {
        always {
            sh '''
            docker logout || true
            rm -rf helm_repo
            '''
        }

        success {
            echo "CI/CD completed successfully"
        }

        failure {
            echo "CI/CD failed"
        }
    }
}
