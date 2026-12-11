// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

/// @title MAVRION
/// @notice Fixed-supply ERC-20-compatible token for deployment on TRON (TRC-20).
/// @dev The complete initial supply is assigned to the explicit recipient.
///      No mint, owner, pause, upgrade, blacklist, tax, or external-control function is provided.
contract MavrionToken {
    string public constant name = "MAVRION";
    string public constant symbol = "MAVRION";
    uint8 public constant decimals = 18;
    uint256 private constant INITIAL_SUPPLY = 150_000_000 * 10 ** 18;

    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    constructor(address initialRecipient) {
        require(initialRecipient != address(0), "MAVRION: zero recipient");
        totalSupply = INITIAL_SUPPLY;
        balanceOf[initialRecipient] = INITIAL_SUPPLY;
        emit Transfer(address(0), initialRecipient, INITIAL_SUPPLY);
    }

    function transfer(address to, uint256 value) external returns (bool) {
        _transfer(msg.sender, to, value);
        return true;
    }

    function approve(address spender, uint256 value) external returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }

    function transferFrom(address from, address to, uint256 value) external returns (bool) {
        uint256 currentAllowance = allowance[from][msg.sender];
        require(currentAllowance >= value, "MAVRION: insufficient allowance");
        if (currentAllowance != type(uint256).max) {
            allowance[from][msg.sender] = currentAllowance - value;
            emit Approval(from, msg.sender, allowance[from][msg.sender]);
        }
        _transfer(from, to, value);
        return true;
    }

    /// @notice Permanently destroys tokens held by the caller.
    function burn(uint256 value) external {
        require(balanceOf[msg.sender] >= value, "MAVRION: burn exceeds balance");
        unchecked {
            balanceOf[msg.sender] -= value;
            totalSupply -= value;
        }
        emit Transfer(msg.sender, address(0), value);
    }

    function _transfer(address from, address to, uint256 value) internal {
        require(to != address(0), "MAVRION: transfer to zero address");
        require(balanceOf[from] >= value, "MAVRION: insufficient balance");
        unchecked {
            balanceOf[from] -= value;
            balanceOf[to] += value;
        }
        emit Transfer(from, to, value);
    }
}
