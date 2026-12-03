pipeline {
  agent any

  tools {
    nodejs 'NodeJS'
  }

  environment {
    // Asegúrate de que cada ID coincida con el que creaste en Credentials
    VITE_SUPABASE_URL = credentials('VITE_SUPABASE_URL')
    VITE_SUPABASE_PUBLISHABLE_KEY = credentials('VITE_SUPABASE_PUBLISHABLE_KEY')
    VITE_VERIFIK_TOKEN = credentials('VITE_VERIFIK_TOKEN')
    VITE_WIKIMEDIA_API_KEY = credentials('VITE_WIKIMEDIA_API_KEY')
    VITE_GEMINI_API_KEY = credentials('VITE_GEMINI_API_KEY')
  }

  stages {
    stage('1. Verificar entorno') {
      steps {
        bat 'node -v && npm -v'
      }
    }

    stage('2. Instalar dependencias') {
      steps {
        bat 'npm ci'
      }
    }

    stage('3. Compilar GECAP') {
      steps {
        bat 'npm run build'
      }
    }
  }

  post {
    success {
      archiveArtifacts artifacts: 'dist/**/*', fingerprint: true
      echo 'Compilacion de GECAP exitosa.'
    }
    failure {
      echo 'El pipeline fallo. Revisa Console Output.'
    }
  }
}