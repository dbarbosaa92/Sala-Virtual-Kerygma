document.addEventListener('DOMContentLoaded', () => {

    const chronoEl = document.getElementById('chrono');
    const examForm = document.getElementById('exam-form');

    if (chronoEl && typeof remainingTimeSeconds !== 'undefined') {
        let timer = remainingTimeSeconds;

        const updateChrono = () => {
            if (timer <= 0) {
                chronoEl.innerHTML = "00:00";
                chronoEl.classList.remove('text-danger');
                chronoEl.classList.add('text-muted');
                
                alert("Tempo esgotado! Suas respostas enviadas ou nota zero registrada automaticamente.");
                examForm.submit(); // Auto-submit when time is up
                return;
            }

            const minutes = Math.floor(timer / 60);
            const seconds = timer % 60;
            chronoEl.innerHTML = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            
            if (timer < 60) {
                chronoEl.classList.add('animate__animated', 'animate__flash');
            }
            
            timer--;
            setTimeout(updateChrono, 1000);
        };

        updateChrono();
    }

    if (examForm) {
        examForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(examForm);
            const bodyData = {};
            const answers = {};
            
            formData.forEach((value, key) => {
                if (key.startsWith('q_')) {
                    answers[key] = value;
                } else {
                    bodyData[key] = value;
                }
            });
            bodyData.answers = answers;

            try {
                const response = await fetch(`/exams/${examId}/submit`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(bodyData)
                });
                
                const result = await response.json();
                if (result.success) {
                    alert(`Prova enviada! Sua nota: ${result.score}%`);
                    window.location.href = '/dashboard';
                } else {
                    alert('Erro ao enviar prova.');
                }
            } catch (err) {
                console.error(err);
                alert('Erro na requisição. Verifique sua conexão.');
            }
        });
    }

});
