pipeline {
    agent any

    environment {
        APP_NAME = "nextjs-app"
        DOCKER_IMAGE = "a8s-frontend:latest"
        CONTAINER_NAME = "a8s-frontend-container"
        PORT = "3000"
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

                    docker build -t $DOCKER_USER/$DOCKER_IMAGE .
                    docker push $DOCKER_USER/$DOCKER_IMAGE
                    '''
                }
        }
}
    }
}