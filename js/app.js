$(document).ready(function() {
    if (typeof checkAuth === 'function') {
        checkAuth();
    }

    initializeBalance();
    updateBalanceDisplay();
    updateTransactionSummary();

    animateCards();
});

function initializeBalance() {
    if (!localStorage.getItem('balance')) {
        localStorage.setItem('balance', '0');
    }

    if (!localStorage.getItem('transactions')) {
        localStorage.setItem('transactions', JSON.stringify([]));
    }

    if (!localStorage.getItem('contacts')) {
        localStorage.setItem('contacts', JSON.stringify([]));
    }
}

function getBalance() {
    return parseInt(localStorage.getItem('balance')) || 0;
}

function setBalance(newBalance) {
    localStorage.setItem('balance', Math.round(newBalance).toString());
    updateBalanceDisplay();
}

function formatCurrency(amount) {
    return Math.round(amount).toLocaleString('es-CL');
}

function updateBalanceDisplay() {
    $('[id*="balance"], [id*="Balance"], #currentBalance, #availableBalance').each(function() {
        const balance = getBalance();
        $(this).text('CLP$' + formatCurrency(balance));
    });
}

function updateTransactionSummary() {
    const transactions = getTransactions();
    const totalTransactions = transactions.length;

    $('#totalTransactions').text(totalTransactions);

    if (totalTransactions > 0) {
        const lastTransaction = transactions[totalTransactions - 1];
        const typeText = getTransactionTypeText(lastTransaction.type);
        const amount = parseFloat(lastTransaction.amount);
        const sign = (lastTransaction.type === 'deposit' || lastTransaction.type === 'received') ? '+' : '-';
        
        $('#lastTransaction').text(`${typeText}: ${sign}CLP$${formatCurrency(Math.abs(amount))}`);
        $('#lastTransactionDate').text(formatDate(lastTransaction.date));
    } else {
        $('#lastTransaction').text('Sin movimientos');
        $('#lastTransactionDate').text('');
    }
}

function getTransactions() {
    const transactionsJson = localStorage.getItem('transactions');
    return transactionsJson ? JSON.parse(transactionsJson) : [];
}

function addTransaction(transaction) {
    const transactions = getTransactions();
    transaction.id = Date.now().toString();
    transaction.date = new Date().toISOString();
    transactions.push(transaction);
    localStorage.setItem('transactions', JSON.stringify(transactions));
    updateTransactionSummary();
    return transaction;
}

function getTransactionTypeText(type) {
    const types = {
        'deposit': 'Depósito',
        'withdrawal': 'Retiro',
        'transfer': 'Transferencia enviada',
        'received': 'Transferencia recibida'
    };
    return types[type] || type;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('es-ES', options);
}

function animateCards() {
    $('.summary-card, .operation-card').each(function(index) {
        $(this).css({
            'opacity': '0',
            'transform': 'translateY(20px)'
        });
        
        setTimeout(() => {
            $(this).animate({
                'opacity': '1',
                'transform': 'translateY(0)'
            }, 500);
        }, index * 100);
    });
}

function showSuccessMessage(message, targetId) {
    const messageDiv = $('#' + targetId);
    messageDiv.removeClass('alert-danger d-none')
              .addClass('alert-success')
              .text(message)
              .fadeIn();

    setTimeout(() => {
        messageDiv.fadeOut(function() {
            $(this).addClass('d-none');
        });
    }, 5000);
}

function showErrorMessage(message, targetId) {
    const messageDiv = $('#' + targetId);
    messageDiv.removeClass('alert-success d-none')
              .addClass('alert-danger')
              .text(message)
              .fadeIn();

    setTimeout(() => {
        messageDiv.fadeOut(function() {
            $(this).addClass('d-none');
        });
    }, 5000);
}
